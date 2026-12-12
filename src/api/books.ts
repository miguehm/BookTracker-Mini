import { z } from 'zod'
import type { Book } from '@/db/schema'

export type BookSource = 'gutendex' | 'openlibrary' | 'google'

export interface SearchResult extends Book {
  source: BookSource
}

export interface SearchOutcome {
  results: SearchResult[]
  failures: BookSource[]
}

export class SearchError extends Error {}

const formatsSchema = z
  .record(z.string(), z.union([z.string(), z.null()]))
  .transform((obj) =>
    Object.fromEntries(
      Object.entries(obj).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    ),
  )

const gutendexSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      authors: z.array(z.object({ name: z.string() })).default([]),
      subjects: z.array(z.string()).default([]),
      languages: z.array(z.string()).default([]),
      formats: formatsSchema.default({}),
    }),
  ),
})

const openLibrarySchema = z.object({
  docs: z.array(
    z.object({
      key: z.string(),
      title: z.string().optional(),
      author_name: z.array(z.string()).optional(),
      subject: z.array(z.string()).optional(),
      language: z.array(z.string()).optional(),
      cover_i: z.number().optional(),
    }),
  ),
})

const googleBooksSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        volumeInfo: z.object({
          title: z.string().optional(),
          authors: z.array(z.string()).optional(),
          categories: z.array(z.string()).optional(),
          language: z.string().optional(),
          imageLinks: z.object({ thumbnail: z.string().optional() }).optional(),
        }),
      }),
    )
    .optional(),
})

/** Réplica de `String.hashCode()` de Kotlin, para conservar los ids del DAO. */
export function kotlinHash(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (Math.imul(31, hash) + input.charCodeAt(i)) | 0
  }
  return hash
}

async function getJson<T>(url: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return schema.parse(await response.json())
}

const PLACEHOLDER_AUTHOR = 'Desconocido'

async function searchGutendex(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const data = await getJson(
    `https://gutendex.com/books/?search=${encodeURIComponent(query)}&page=1`,
    gutendexSchema,
    signal,
  )

  return data.results.map((item) => ({
    id: item.id,
    source: 'gutendex',
    title: item.title,
    authors: item.authors.map((a) => a.name),
    subjects: item.subjects,
    languages: item.languages,
    formats: item.formats,
    readingStatus: 'TO_READ',
    rating: null,
    startDate: null,
    finishDate: null,
    review: null,
    isFavorite: false,
    dateAdded: Date.now(),
  }))
}

async function searchOpenLibrary(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const data = await getJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=20`,
    openLibrarySchema,
    signal,
  )

  return data.docs.map((doc) => {
    const formats: Record<string, string> = doc.cover_i
      ? { 'image/jpeg': `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` }
      : {}

    return {
      id: kotlinHash(doc.key) + 1_000_000,
      source: 'openlibrary' as const,
      title: doc.title ?? PLACEHOLDER_AUTHOR,
      authors: doc.author_name ?? [PLACEHOLDER_AUTHOR],
      subjects: (doc.subject ?? []).slice(0, 5),
      languages: doc.language ?? [],
      formats,
      readingStatus: 'TO_READ' as const,
      rating: null,
      startDate: null,
      finishDate: null,
      review: null,
      isFavorite: false,
      dateAdded: Date.now(),
    }
  })
}

async function searchGoogleBooks(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const data = await getJson(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`,
    googleBooksSchema,
    signal,
  )

  return (data.items ?? []).map((item) => {
    const info = item.volumeInfo
    const thumbnail = info.imageLinks?.thumbnail?.replace('http://', 'https://')
    const formats: Record<string, string> = thumbnail ? { 'image/jpeg': thumbnail } : {}

    return {
      id: kotlinHash(item.id) + 2_000_000,
      source: 'google' as const,
      title: info.title ?? PLACEHOLDER_AUTHOR,
      authors: info.authors ?? [PLACEHOLDER_AUTHOR],
      subjects: info.categories ?? [],
      languages: info.language ? [info.language] : [],
      formats,
      readingStatus: 'TO_READ' as const,
      rating: null,
      startDate: null,
      finishDate: null,
      review: null,
      isFavorite: false,
      dateAdded: Date.now(),
    }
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
  options: { language?: string; signal?: AbortSignal } = {},
): Promise<SearchOutcome> {
  const clean = query.trim()
  if (clean.length === 0) return { results: [], failures: [] }

  const sources: Array<[BookSource, (q: string, s?: AbortSignal) => Promise<SearchResult[]>]> = [
    ['gutendex', searchGutendex],
    ['openlibrary', searchOpenLibrary],
    ['google', searchGoogleBooks],
  ]

  const settled = await Promise.allSettled(
    sources.map(([, search]) => search(clean, options.signal)),
  )

  const results: SearchResult[] = []
  const failures: BookSource[] = []

  settled.forEach((outcome, index) => {
    const [name] = sources[index]
    if (outcome.status === 'fulfilled') results.push(...outcome.value)
    else failures.push(name)
  })

  if (results.length === 0 && failures.length === sources.length) {
    throw new SearchError('No ha respondido ninguna de las tres fuentes')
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
