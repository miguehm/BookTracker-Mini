import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { Heart, Plus } from 'lucide-react'
import { getStats, listBooks, removeBook, saveBook, updateBook } from '@/db/books'
import type { Book, ReadingStatus } from '@/db/schema'
import { AddBookDialog } from '@/components/AddBookDialog'
import { BookRow } from '@/components/BookRow'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState } from '@/components/EmptyState'
import { StatusTabs } from '@/components/StatusTabs'

export function LibraryPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<ReadingStatus>('TO_READ')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [adding, setAdding] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Book | null>(null)

  const books =
    useLiveQuery(() => listBooks({ status, favoritesOnly }), [status, favoritesOnly]) ?? []
  const stats = useLiveQuery(() => getStats(), [])

  const counts = {
    TO_READ: stats?.toRead ?? 0,
    READING: stats?.reading ?? 0,
    FINISHED: stats?.finished ?? 0,
  }

  async function handleSave({ title, authors }: { title: string; authors: string[] }) {
    const now = Date.now()
    await saveBook({
      id: now,
      title,
      authors,
      subjects: [],
      languages: [],
      formats: {},
      readingStatus: status,
      rating: null,
      startDate: null,
      finishDate: null,
      review: null,
      isFavorite: false,
      dateAdded: now,
    })
    setAdding(false)
  }

  async function handleDelete() {
    if (!pendingDelete) return
    await removeBook(pendingDelete.id)
    setPendingDelete(null)
  }

  return (
    <div className="mx-auto max-w-lg">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[34px] leading-none">{t('Biblioteca')}</h1>
          <p className="mt-2 text-[13px] text-ink-muted">
            {t('{{total}} libros · {{reading}} leyendo', {
              total: stats?.total ?? 0,
              reading: stats?.reading ?? 0,
            })}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            aria-label={t('Solo favoritos')}
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
            className={[
              'rounded-full p-2',
              favoritesOnly ? 'bg-arena/60 text-terracotta' : 'text-ink-muted hover:bg-arena/40',
            ].join(' ')}
          >
            <Heart size={18} className={favoritesOnly ? 'fill-terracotta text-terracotta' : ''} />
          </button>

          <button
            type="button"
            aria-label={t('Añadir libro')}
            onClick={() => setAdding(true)}
            className="rounded-full bg-terracotta p-2 text-ink"
          >
            <Plus size={18} />
          </button>
        </div>
      </header>

      <StatusTabs value={status} counts={counts} onChange={setStatus} />

      {books.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={favoritesOnly ? t('Sin favoritos') : t('Nada por aquí')}
            hint={
              favoritesOnly
                ? t('Marca un libro con el corazón para verlo en esta lista.')
                : t('Añade un libro a mano o búscalo en las tres fuentes.')
            }
            action={
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="rounded-lg bg-terracotta px-4 py-2 text-sm font-medium text-ink"
              >
                {t('Añadir el primero')}
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-2">
          {books.map((book) => (
            <BookRow
              key={book.id}
              book={book}
              onToggleFavorite={(b) => void updateBook(b.id, { isFavorite: !b.isFavorite })}
              onDelete={setPendingDelete}
            />
          ))}
        </ul>
      )}

      <AddBookDialog open={adding} onClose={() => setAdding(false)} onSave={handleSave} />

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('¿Borrar libro?')}
        message={
          pendingDelete
            ? t('«{{title}}» saldrá de tu biblioteca.', { title: pendingDelete.title })
            : undefined
        }
        onConfirm={() => void handleDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
