import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SearchPage } from './SearchPage'
import { clearLibrary, listBooks } from '@/db/books'

function renderSearch() {
  return render(
    <MemoryRouter>
      <SearchPage />
    </MemoryRouter>,
  )
}

const gutendexBody = {
  results: [
    {
      id: 345,
      title: 'Dune',
      authors: [{ name: 'Frank Herbert' }],
      languages: ['en'],
      formats: {},
    },
  ],
}

beforeEach(async () => {
  await clearLibrary()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SearchPage', () => {
  it('busca y muestra resultados de las fuentes que responden', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('gutendex')) {
          return Promise.resolve({ ok: true, status: 200, json: async () => gutendexBody } as Response)
        }
        return Promise.resolve({ ok: false, status: 503, json: async () => ({}) } as Response)
      }),
    )

    renderSearch()

    fireEvent.change(screen.getByLabelText('Buscar libros'), { target: { value: 'dune' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByText('Dune')).toBeInTheDocument()
    expect(screen.getByText(/Sin respuesta: Open Library/)).toBeInTheDocument()
  })

  it('añade un resultado a la biblioteca', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve({
          ok: url.includes('gutendex'),
          status: 200,
          json: async () => (url.includes('gutendex') ? gutendexBody : {}),
        } as Response),
      ),
    )

    renderSearch()

    fireEvent.change(screen.getByLabelText('Buscar libros'), { target: { value: 'dune' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Añadir' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Añadido' })).toBeDisabled())

    const books = await listBooks()
    expect(books).toHaveLength(1)
    expect(books[0].title).toBe('Dune')
    expect(books[0].readingStatus).toBe('TO_READ')
  })

  it('muestra error si fallan las tres fuentes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: false, status: 500, json: async () => ({}) } as Response)),
    )

    renderSearch()

    fireEvent.change(screen.getByLabelText('Buscar libros'), { target: { value: 'dune' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ninguna fuente ha respondido')
  })
})
