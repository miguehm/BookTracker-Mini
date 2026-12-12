import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { BookDetailPage } from './BookDetailPage'
import { clearLibrary, getBook, saveBook } from '@/db/books'
import type { Book } from '@/db/schema'

const base: Book = {
  id: 1,
  title: 'Dune',
  authors: ['Frank Herbert'],
  subjects: [],
  languages: ['en'],
  formats: {},
  readingStatus: 'TO_READ',
  rating: null,
  startDate: null,
  finishDate: null,
  review: null,
  isFavorite: false,
  dateAdded: 1,
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/book/1']}>
      <Routes>
        <Route path="/book/:id" element={<BookDetailPage />} />
        <Route path="/" element={<p>Biblioteca</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await clearLibrary()
})

describe('BookDetailPage', () => {
  it('muestra el libro y guarda la valoración', async () => {
    await saveBook(base)
    renderDetail()

    expect(await screen.findByRole('heading', { name: 'Dune' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '4 estrellas' }))

    await waitFor(async () => {
      const book = await getBook(1)
      expect(book?.rating).toBe(4)
    })
  })

  it('guarda la reseña al salir del campo', async () => {
    await saveBook(base)
    renderDetail()

    const textarea = await screen.findByLabelText('Reseña')
    fireEvent.change(textarea, { target: { value: 'Imprescindible' } })
    fireEvent.blur(textarea)

    await waitFor(async () => {
      const book = await getBook(1)
      expect(book?.review).toBe('Imprescindible')
    })
  })

  it('al pasar a leyendo rellena la fecha de inicio', async () => {
    await saveBook(base)
    renderDetail()

    fireEvent.change(await screen.findByLabelText('Estado'), { target: { value: 'READING' } })

    await waitFor(async () => {
      const book = await getBook(1)
      expect(book?.readingStatus).toBe('READING')
      expect(book?.startDate).toBeTypeOf('number')
    })
  })

  it('borra y vuelve a la biblioteca', async () => {
    await saveBook(base)
    renderDetail()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar libro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText('Biblioteca')).toBeInTheDocument()
    await waitFor(async () => expect(await getBook(1)).toBeUndefined())
  })
})
