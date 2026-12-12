import { z } from 'zod'
import type { Book } from '@/db/schema'

export type BookSource = 'gutendex' | 'openlibrary' | 'google'

export interface SearchResult extends Book {
  source: BookSource
}

export interface SourceFailure {
  source: BookSource
  reason: string
}

export interface SearchOutcome {
  results: SearchResult[]
  failures: SourceFailure[]
}

export class SearchError extends Error {}

export interface SearchOptions {
  language?: string
  googleApiKey?: string
  signal?: AbortSignal
}

const PLACEHOLDER_TITLE = 'Sin título'
const PLACEHOLDER_AUTHOR = 'Desconocido'

/** Gutendex puede colgarse sin cerrar la conexión: sin esto la búsqueda no termina. */
const SOURCE_TIMEOUT_MS = 9000

function cleanFormats(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

/**
 * Se valida **elemento a elemento**: un registro raro de cualquiera de las tres
 * APIs no puede tumbar la fuente entera, que es lo que pasaba validando el array.
 */
const gutendexItem = z.object({
  id: z.number(),
  title: z.string().nullish(),
  authors: z.array(z.object({ name: z.string() })).nullish(),
  subjects: z.array(z.string()).nullish(),
  languages: z.array(z.string()).nullish(),
  formats: z.unknown().optional(),
})

const openLibraryItem = z.object({
  key: z.string(),
  title: z.string().nullish(),
  author_name: z.array(z.string()).nullish(),
  subject: z.array(z.string()).nullish(),
  language: z.array(z.string()).nullish(),
  cover_i: z.number().nullish(),
})

const googleItem = z.object({
  id: z.string(),
  volumeInfo: z
    .object({
      title: z.string().nullish(),
      authors: z.array(z.string()).nullish(),
      categories: z.array(z.string()).nullish(),
      language: z.string().nullish(),
      imageLinks: z.object({ thumbnail: z.string().nullish() }).nullish(),
    })
    .nullish(),
})

/** Réplica de `String.hashCode()` de Kotlin, para conservar los ids del DAO. */
export function kotlinHash(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (Math.imul(31, hash) + input.charCodeAt(i)) | 0
  }
  return hash
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS)

  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    if (controller.signal.aborted) throw new Error('sin respuesta')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function baseBook(overrides: Partial<Book> & Pick<Book, 'id' | 'title'>): Book {
  return {
    authors: [],
    subjects: [],
    languages: [],
    formats: {},
    readingStatus: 'TO_READ',
    rating: null,
    startDate: null,
    finishDate: null,
    review: null,
    isFavorite: false,
    dateAdded: Date.now(),
    ...overrides,
  }
}

async function searchGutendex(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const data = (await getJson(
    `https://gutendex.com/books/?search=${encodeURIComponent(query)}&page=1`,
    signal,
  )) as { results?: unknown }

  return asArray(data.results).flatMap((raw) => {
    const parsed = gutendexItem.safeParse(raw)
    if (!parsed.success) return []

    const item = parsed.data
    return [
      {
        ...baseBook({
          id: item.id,
          title: item.title ?? PLACEHOLDER_TITLE,
          authors: item.authors?.map((author) => author.name) ?? [],
          subjects: item.subjects ?? [],
          languages: item.languages ?? [],
          formats: cleanFormats(item.formats),
        }),
        source: 'gutendex' as const,
      },
    ]
  })
}

async function searchOpenLibrary(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResult[]> {
  const data = (await getJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=20`,
    signal,
  )) as { docs?: unknown }

  return asArray(data.docs).flatMap((raw) => {
    const parsed = openLibraryItem.safeParse(raw)
    if (!parsed.success) return []

    const doc = parsed.data
    return [
      {
        ...baseBook({
          id: kotlinHash(doc.key) + 1_000_000,
          title: doc.title ?? PLACEHOLDER_TITLE,
          authors: doc.author_name ?? [PLACEHOLDER_AUTHOR],
          subjects: (doc.subject ?? []).slice(0, 5),
          languages: doc.language ?? [],
          formats: doc.cover_i
            ? { 'image/jpeg': `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` }
            : {},
        }),
        source: 'openlibrary' as const,
      },
    ]
  })
}

async function searchGoogleBooks(
  query: string,
  options: SearchOptions,
): Promise<SearchResult[]> {
  const params = new URLSearchParams({ q: query, maxResults: '20' })
  if (options.googleApiKey) params.set('key', options.googleApiKey)

  const data = (await getJson(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`,
    options.signal,
  )) as { items?: unknown }

  return asArray(data.items).flatMap((raw) => {
    const parsed = googleItem.safeParse(raw)
    if (!parsed.success) return []

    const info = parsed.data.volumeInfo
    const thumbnail = info?.imageLinks?.thumbnail?.replace('http://', 'https://')

    return [
      {
        ...baseBook({
          id: kotlinHash(parsed.data.id) + 2_000_000,
          title: info?.title ?? PLACEHOLDER_TITLE,
          authors: info?.authors ?? [PLACEHOLDER_AUTHOR],
          subjects: info?.categories ?? [],
          languages: info?.language ? [info.language] : [],
          formats: thumbnail ? { 'image/jpeg': thumbnail } : {},
        }),
        source: 'google' as const,
      },
    ]
  })
}

function dedupeKey(book: Book): string {
  return `${book.title.toLowerCase()}_${book.authors.join(', ').toLowerCase()}`
}

/**
 * Consulta las tres fuentes en paralelo y tolera fallos parciales, igual que
 * el `supervisorScope` de la app Kotlin: solo se lanza si fallan todas.
 */
export async function searchBooks(
  query: string,
  options: SearchOptions = {},
): Promise<SearchOutcome> {
  const clean = query.trim()
  if (clean.length === 0) return { results: [], failures: [] }

  const settled = await Promise.allSettled([
    searchGutendex(clean, options.signal),
    searchOpenLibrary(clean, options.signal),
    searchGoogleBooks(clean, options),
  ])

  const names: BookSource[] = ['gutendex', 'openlibrary', 'google']
  const results: SearchResult[] = []
  const failures: SourceFailure[] = []

  settled.forEach((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      results.push(...outcome.value)
      return
    }

    const error = outcome.reason
    const reason =
      error instanceof Error ? error.message : typeof error === 'string' ? error : 'error'
    failures.push({ source: names[index], reason })
  })

  if (results.length === 0 && failures.length === names.length) {
    throw new SearchError(
      `Ninguna fuente ha respondido (${failures.map((f) => f.reason).join(', ')})`,
    )
  }

  const language = options.language
  const filtered = language
    ? results.filter((book) =>
        book.languages.some((code) => code.toLowerCase().includes(language.toLowerCase())),
      )
    : results

  const finalResults = filtered.length > 0 ? filtered : results

  const seen = new Set<string>()
  const deduped = finalResults.filter((book) => {
    const key = dedupeKey(book)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return { results: deduped, failures }
}
