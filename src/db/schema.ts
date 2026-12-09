import Dexie, { type Table } from 'dexie'

export type ReadingStatus = 'TO_READ' | 'READING' | 'FINISHED'

export const READING_STATUSES: ReadingStatus[] = ['TO_READ', 'READING', 'FINISHED']

/**
 * Copia exacta de `BookEntity` (app Kotlin) para que el export de Gson
 * se importe sin traducción de campos.
 */
export interface Book {
  id: number
  title: string
  authors: string[]
  subjects: string[]
  languages: string[]
  formats: Record<string, string>
  readingStatus: ReadingStatus
  rating: number | null
  startDate: number | null
  finishDate: number | null
  review: string | null
  isFavorite: boolean
  dateAdded: number
}

export interface Setting {
  key: string
  value: unknown
}

export class BookTrackerDB extends Dexie {
  books!: Table<Book, number>
  settings!: Table<Setting, string>

  constructor(name = 'booktracker') {
    super(name)
    this.version(1).stores({
      books: 'id, readingStatus, isFavorite, dateAdded, finishDate',
      settings: 'key',
    })
  }
}

export const db = new BookTrackerDB()
