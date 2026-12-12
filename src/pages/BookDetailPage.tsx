import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Heart, Share2, Trash2 } from 'lucide-react'
import { getBook, removeBook, updateBook } from '@/db/books'
import type { ReadingStatus } from '@/db/schema'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { RatingInput } from '@/components/RatingInput'
import { ShareCard } from '@/components/ShareCard'
import { fetchAsDataUrl, shareImage } from '@/lib/share'

const STATUS_LABEL: Record<ReadingStatus, string> = {
  TO_READ: 'Por leer',
  READING: 'Leyendo',
  FINISHED: 'Terminados',
}

function toDateInput(value: number | null): string {
  if (value == null) return ''
  return new Date(value).toISOString().slice(0, 10)
}

function fromDateInput(value: string): number | null {
  if (!value) return null
  return new Date(`${value}T12:00:00`).getTime()
}

export function BookDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const navigate = useNavigate()
  const bookId = Number(id)
  const book = useLiveQuery(() => getBook(bookId), [bookId])

  const [review, setReview] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [shareStatus, setShareStatus] = useState<string | null>(null)
  const [coverData, setCoverData] = useState<string | null>(null)

  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (book) setReview(book.review ?? '')
  }, [book?.id])

  if (!book) {
    return (
      <div className="mx-auto max-w-lg">
        <p className="text-ink-muted">{t('Libro no encontrado.')}</p>
        <Link to="/" className="mt-2 inline-block text-sm underline">
          {t('Volver a la biblioteca')}
        </Link>
      </div>
    )
  }

  const cover = book.formats['image/jpeg'] ?? book.formats['image/png']

  async function changeStatus(status: ReadingStatus) {
    const patch: Record<string, unknown> = { readingStatus: status }
    const now = Date.now()

    if (status === 'READING' && book?.startDate == null) patch.startDate = now
    if (status === 'FINISHED' && book?.finishDate == null) patch.finishDate = now

    await updateBook(bookId, patch)
  }

  async function handleShare() {
    const node = cardRef.current
    if (!node) return

    setShareStatus(t('Generando…'))
    try {
      const dataUrl = cover ? await fetchAsDataUrl(cover) : null
      setCoverData(dataUrl)
      await new Promise((resolve) => setTimeout(resolve, 80))

      const outcome = await shareImage(node, `booktracker-${bookId}.png`)
      setShareStatus(outcome === 'shared' ? t('Compartido') : t('Imagen descargada'))
    } catch {
      setShareStatus(t('No se pudo generar la imagen'))
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/" aria-label={t('Volver')} className="rounded-full p-2 text-ink-muted">
          <ArrowLeft size={20} />
        </Link>

        <div className="flex gap-1">
          <button
            type="button"
            aria-label={book.isFavorite ? t('Quitar de favoritos') : t('Marcar como favorito')}
            aria-pressed={book.isFavorite}
            onClick={() => void updateBook(bookId, { isFavorite: !book.isFavorite })}
            className="rounded-full p-2 text-ink-muted"
          >
            <Heart size={20} className={book.isFavorite ? 'fill-terracotta text-terracotta' : ''} />
          </button>
          <button
            type="button"
            aria-label={t('Compartir')}
            onClick={() => void handleShare()}
            className="rounded-full p-2 text-ink-muted"
          >
            <Share2 size={20} />
          </button>
          <button
            type="button"
            aria-label={t('Borrar libro')}
            onClick={() => setConfirmingDelete(true)}
            className="rounded-full p-2 text-ink-muted"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      <div className="flex gap-4">
        <div className="h-40 w-28 shrink-0 overflow-hidden rounded-lg bg-arena/60">
          {cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : null}
        </div>

        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-tight">{book.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{book.authors.join(', ')}</p>

          <label htmlFor="book-status" className="mt-3 block text-xs text-ink-muted">
            {t('Estado')}
          </label>
          <select
            id="book-status"
            value={book.readingStatus}
            onChange={(event) => void changeStatus(event.target.value as ReadingStatus)}
            className="mt-1 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
          >
            {(Object.keys(STATUS_LABEL) as ReadingStatus[]).map((status) => (
              <option key={status} value={status}>
                {t(STATUS_LABEL[status])}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="text-sm text-ink-muted">{t('Valoración')}</h2>
        <RatingInput value={book.rating} onChange={(rating) => void updateBook(bookId, { rating })} />
      </section>

      <section className="mt-5">
        <label htmlFor="book-review" className="text-sm text-ink-muted">
          {t('Reseña')}
        </label>
        <textarea
          id="book-review"
          value={review}
          onChange={(event) => setReview(event.target.value)}
          onBlur={() => void updateBook(bookId, { review: review.trim() || null })}
          rows={4}
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        />
      </section>

      <section className="mt-5 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="book-start" className="text-sm text-ink-muted">
            {t('Empezado')}
          </label>
          <input
            id="book-start"
            type="date"
            value={toDateInput(book.startDate)}
            onChange={(event) =>
              void updateBook(bookId, { startDate: fromDateInput(event.target.value) })
            }
            className="mt-1 w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="book-finish" className="text-sm text-ink-muted">
            {t('Fecha de fin')}
          </label>
          <input
            id="book-finish"
            type="date"
            value={toDateInput(book.finishDate)}
            onChange={(event) =>
              void updateBook(bookId, { finishDate: fromDateInput(event.target.value) })
            }
            className="mt-1 w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
          />
        </div>
      </section>

      {shareStatus && <p className="mt-4 text-sm text-ink-muted">{shareStatus}</p>}

      <div style={{ position: 'fixed', left: -99999, top: 0 }} aria-hidden>
        <div ref={cardRef}>
          <ShareCard book={book} coverUrl={coverData} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title={t('¿Borrar libro?')}
        message={t('«{{title}}» saldrá de tu biblioteca.', { title: book.title })}
        onConfirm={() => {
          void removeBook(bookId).then(() => navigate('/'))
        }}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  )
}
