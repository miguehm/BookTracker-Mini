import { beforeEach, describe, expect, it } from 'vitest'
import type { Book } from './schema'
import {
  clearLibrary,
  exportLibrary,
  getBook,
  getStats,
  importLibrary,
  listBooks,
  removeBook,
  saveBook,
  updateBook,
} from './books'

function makeBook(overrides: Partial<Book> = {}): Book {
  return {
    id: 1,
    title: 'Dune',
    authors: ['Frank Herbert'],
    subjects: ['Science fiction'],
    languages: ['en'],
    formats: { 'image/jpeg': 'https://example.com/dune.jpg' },
    readingStatus: 'TO_READ',
    rating: null,
    startDate: null,
    finishDate: null,
    review: null,
    isFavorite: false,
    dateAdded: 1_700_000_000_000,
    ...overrides,
  }
}

beforeEach(async () => {
  await clearLibrary()
})

describe('biblioteca', () => {
  it('guarda y recupera un libro', async () => {
    await saveBook(makeBook())
    const book = await getBook(1)
    expect(book?.title).toBe('Dune')
  })

  it('filtra por estado y por favoritos', async () => {
    await saveBook(makeBook({ id: 1, readingStatus: 'TO_READ' }))
    await saveBook(makeBook({ id: 2, title: 'Hyperion', readingStatus: 'READING', startDate: 10 }))
    await saveBook(
      makeBook({ id: 3, title: 'Solaris', readingStatus: 'FINISHED', isFavorite: true, finishDate: 20 }),
    )

    expect((await listBooks({ status: 'TO_READ' })).map((b) => b.id)).toEqual([1])
    expect((await listBooks({ status: 'READING' })).map((b) => b.id)).toEqual([2])
    expect((await listBooks({ status: 'FINISHED' })).map((b) => b.id)).toEqual([3])
    expect((await listBooks({ favoritesOnly: true })).map((b) => b.id)).toEqual([3])
  })

  it('ordena los terminados por fecha de fin descendente', async () => {
    await saveBook(makeBook({ id: 1, title: 'A', readingStatus: 'FINISHED', finishDate: 100 }))
    await saveBook(makeBook({ id: 2, title: 'B', readingStatus: 'FINISHED', finishDate: 300 }))
    await saveBook(makeBook({ id: 3, title: 'C', readingStatus: 'FINISHED', finishDate: 200 }))

    expect((await listBooks({ status: 'FINISHED' })).map((b) => b.id)).toEqual([2, 3, 1])
  })

  it('actualiza campos parciales y borra', async () => {
    await saveBook(makeBook())
    await updateBook(1, { rating: 4, review: 'Excelente' })

    const updated = await getBook(1)
    expect(updated?.rating).toBe(4)
    expect(updated?.review).toBe('Excelente')

    await removeBook(1)
    expect(await getBook(1)).toBeUndefined()
  })
})

describe('estadísticas', () => {
  it('cuenta por estado y promedia solo los terminados con rating', async () => {
    await saveBook(makeBook({ id: 1, readingStatus: 'TO_READ' }))
    await saveBook(makeBook({ id: 2, readingStatus: 'READING' }))
    await saveBook(makeBook({ id: 3, readingStatus: 'FINISHED', rating: 5, isFavorite: true }))
    await saveBook(makeBook({ id: 4, readingStatus: 'FINISHED', rating: 3 }))
    await saveBook(makeBook({ id: 5, readingStatus: 'FINISHED', rating: null }))

    const stats = await getStats()
    expect(stats).toEqual({
      total: 5,
      toRead: 1,
      reading: 1,
      finished: 3,
      favorites: 1,
      averageRating: 4,
    })
  })

  it('devuelve null sin ratings', async () => {
    await saveBook(makeBook())
    expect((await getStats()).averageRating).toBeNull()
  })
})

describe('export e import', () => {
  it('hace roundtrip conservando todos los campos', async () => {
    const original = makeBook({
      id: 42,
      readingStatus: 'FINISHED',
      rating: 5,
      review: 'Un clásico',
      finishDate: 1_700_000_500_000,
      isFavorite: true,
    })
    await saveBook(original)

    const json = await exportLibrary()
    await clearLibrary()
    expect(await getBook(42)).toBeUndefined()

    const result = await importLibrary(json)
    expect(result).toEqual({ imported: 1, skipped: 0 })
    expect(await getBook(42)).toEqual(original)
  })

  it('importa el JSON de Gson sin los campos nulos', async () => {
    const gsonLike = JSON.stringify([
      {
        id: 7,
        title: 'El nombre del viento',
        authors: ['Patrick Rothfuss'],
        subjects: ['Fantasy'],
        languages: ['es'],
        formats: {},
        readingStatus: 'TO_READ',
        isFavorite: false,
        dateAdded: 1_700_000_000_000,
      },
    ])

    const result = await importLibrary(gsonLike)
    expect(result.imported).toBe(1)

    const book = await getBook(7)
    expect(book?.rating).toBeNull()
    expect(book?.review).toBeNull()
    expect(book?.startDate).toBeNull()
  })

  it('cuenta y descarta entradas inválidas sin romper el import', async () => {
    const mixed = JSON.stringify([{ id: 1, title: 'Válido' }, { id: 'no-numérico', title: 'X' }])
    const result = await importLibrary(mixed)

    expect(result.imported).toBe(1)
    expect(result.skipped).toBe(1)
  })

  it('rechaza un JSON que no es una lista', async () => {
    await expect(importLibrary('{"foo": 1}')).rejects.toThrow(/lista de libros/)
  })
})
