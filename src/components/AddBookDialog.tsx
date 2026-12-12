import { useState, type FormEvent } from 'react'

interface AddBookDialogProps {
  open: boolean
  onClose: () => void
  onSave: (input: { title: string; authors: string[] }) => void
}

export function AddBookDialog({ open, onClose, onSave }: AddBookDialogProps) {
  const [title, setTitle] = useState('')
  const [authors, setAuthors] = useState('')

  if (!open) return null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return

    onSave({
      title: cleanTitle,
      authors: authors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
    })

    setTitle('')
    setAuthors('')
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <form
        onSubmit={handleSubmit}
        aria-label="Añadir libro"
        className="w-full max-w-sm rounded-2xl bg-surface p-5"
      >
        <h2 className="mb-4 text-lg font-semibold">Añadir libro</h2>

        <label htmlFor="book-title" className="block text-sm text-ink-muted">
          Título
        </label>
        <input
          id="book-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
          className="mt-1 mb-3 w-full rounded-lg border border-line bg-paper px-3 py-2"
        />

        <label htmlFor="book-authors" className="block text-sm text-ink-muted">
          Autores (separados por coma)
        </label>
        <input
          id="book-authors"
          value={authors}
          onChange={(e) => setAuthors(e.target.value)}
          className="mt-1 mb-5 w-full rounded-lg border border-line bg-paper px-3 py-2"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-ink-muted"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-ink"
          >
            Guardar
          </button>
        </div>
      </form>
    </div>
  )
}
