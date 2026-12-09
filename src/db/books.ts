import { z } from 'zod'
import { db, type Book, type ReadingStatus } from './schema'

export interface ListOptions {
  status?: ReadingStatus
  favoritesOnly?: boolean
}

export interface LibraryStats {
  total: number
  toRead: number
  reading: number
  finished: number
  favorites: number
  averageRating: number | null
}

export interface ImportResult {
  imported: number
  skipped: number
}

const statusSchema = z.enum(['TO_READ', 'READING', 'FINISHED'])

/**
 * Tolerante a propósito: el Gson de la app Android omite los campos nulos,
 * así que `rating`, `startDate`, `finishDate` y `review` pueden no venir.
 */
const bookSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  authors: z.array(z.string()).default([]),
  subjects: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  formats: z.record(z.string(), z.string()).default({}),
  readingStatus: statusSchema.default('TO_READ'),
  rating: z.number().int().min(1).max(5).nullable().default(null),
  startDate: z.number().nullable().default(null),
  finishDate: z.number().nullable().default(null),
  review: z.string().nullable().default(null),
  isFavorite: z.boolean().default(false),
  dateAdded: z.number().default(() => Date.now()),
})

/** El DAO ordena por fecha distinta según el estado; esto lo replica. */
function sortFor(book: Book): number {
  if (book.readingStatus === 'FINISHED') return book.finishDate ?? book.dateAdded
  if (book.readingStatus === 'READING') return book.startDate ?? book.dateAdded
  return book.dateAdded
}

export async function listBooks(options: ListOptions = {}): Promise<Book[]> {
  const books = options.status
    ? await db.books.where('readingStatus').equals(options.status).toArray()
    : await db.books.toArray()

  const filtered = options.favoritesOnly ? books.filter((b) => b.isFavorite) : books
  return filtered.sort((a, b) => sortFor(b) - sortFor(a))
}

export function getBook(id: number): Promise<Book | undefined> {
  return db.books.get(id)
}

export function saveBook(book: Book): Promise<number> {
  return db.books.put(book)
}

export async function updateBook(id: number, patch: Partial<Omit<Book, 'id'>>): Promise<number> {
  return db.books.update(id, patch as Partial<Book>)
}

export function removeBook(id: number): Promise<void> {
  return db.books.delete(id)
}

export function clearLibrary(): Promise<void> {
  return db.books.clear()
}

export async function getStats(): Promise<LibraryStats> {
  const books = await db.books.toArray()
  const finished = books.filter((b) => b.readingStatus === 'FINISHED')
  const rated = finished.filter((b) => b.rating != null)

  return {
    total: books.length,
    toRead: books.filter((b) => b.readingStatus === 'TO_READ').length,
    reading: books.filter((b) => b.readingStatus === 'READING').length,
    finished: finished.length,
    favorites: books.filter((b) => b.isFavorite).length,
    averageRating:
      rated.length === 0
        ? null
        : rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length,
  }
}

/** Mismo formato que `ExportImportHelper.exportToJson`: un array JSON. */
export function serializeLibrary(books: Book[]): string {
  return JSON.stringify(books, null, 2)
}

export async function exportLibrary(): Promise<string> {
  return serializeLibrary(await db.books.toArray())
}

function extractArray(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) return parsed
  if (parsed && typeof parsed === 'object' && 'books' in parsed) {
    const books = (parsed as { books: unknown }).books
    if (Array.isArray(books)) return books
  }
  throw new Error('El JSON no contiene una lista de libros')
}

export async function importLibrary(json: string): Promise<ImportResult> {
  const parsed = JSON.parse(json) as unknown
  const items = extractArray(parsed)

  const valid: Book[] = []
  let skipped = 0

  for (const item of items) {
    const result = bookSchema.safeParse(item)
    if (result.success) valid.push(result.data)
    else skipped += 1
  }

  if (valid.length > 0) await db.books.bulkPut(valid)
  return { imported: valid.length, skipped }
}
