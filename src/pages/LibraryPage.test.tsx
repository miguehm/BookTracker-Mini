import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LibraryPage } from './LibraryPage'
import { clearLibrary, saveBook } from '@/db/books'

function renderLibrary() {
  return render(
    <MemoryRouter>
      <LibraryPage />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await clearLibrary()
})

describe('LibraryPage', () => {
  it('arranca vacía y añade un libro', async () => {
    renderLibrary()

    expect(await screen.findByText('Nada por aquí')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Añadir libro' }))
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Dune' } })
    fireEvent.change(screen.getByLabelText(/Autores/), { target: { value: 'Frank Herbert' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Dune')).toBeInTheDocument()
    expect(screen.getByText('Frank Herbert')).toBeInTheDocument()
  })

  it('separa por pestañas de estado', async () => {
    const base = {
      authors: ['Autor'],
      subjects: [],
      languages: [],
      formats: {},
      rating: null,
      startDate: null,
      finishDate: null,
      review: null,
      isFavorite: false,
      dateAdded: 1,
    }
    await saveBook({ ...base, id: 1, title: 'Pendiente', readingStatus: 'TO_READ' })
    await saveBook({ ...base, id: 2, title: 'En curso', readingStatus: 'READING' })

    renderLibrary()

    expect(await screen.findByText('Pendiente')).toBeInTheDocument()
    expect(screen.queryByText('En curso')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Leyendo/ }))

    expect(await screen.findByText('En curso')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Pendiente')).not.toBeInTheDocument())
  })

  it('filtra por favoritos', async () => {
    const base = {
      authors: [],
      subjects: [],
      languages: [],
      formats: {},
      rating: null,
      startDate: null,
      finishDate: null,
      review: null,
      isFavorite: false,
      dateAdded: 1,
    }
    await saveBook({ ...base, id: 1, title: 'Favorito', readingStatus: 'TO_READ', isFavorite: true })
    await saveBook({ ...base, id: 2, title: 'Normal', readingStatus: 'TO_READ' })

    renderLibrary()
    expect(await screen.findByText('Favorito')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Solo favoritos' }))

    await waitFor(() => expect(screen.queryByText('Normal')).not.toBeInTheDocument())
    expect(screen.getByText('Favorito')).toBeInTheDocument()
  })

  it('borra con confirmación', async () => {
    await saveBook({
      id: 1,
      title: 'Solaris',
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
      dateAdded: 1,
    })

    renderLibrary()
    expect(await screen.findByText('Solaris')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Solaris' }))
    expect(screen.getByRole('dialog', { name: '¿Borrar libro?' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(screen.queryByText('Solaris')).not.toBeInTheDocument())
    expect(screen.getByText('Nada por aquí')).toBeInTheDocument()
  })
})
