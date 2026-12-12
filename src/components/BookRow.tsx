import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Heart, Trash2 } from 'lucide-react'
import type { Book } from '@/db/schema'
import { RatingStars } from './RatingStars'

interface BookRowProps {
  book: Book
  onToggleFavorite: (book: Book) => void
  onDelete: (book: Book) => void
}

export function BookRow({ book, onToggleFavorite, onDelete }: BookRowProps) {
  const { t } = useTranslation()
  const cover = book.formats['image/jpeg'] ?? book.formats['image/png']

  return (
    <li className="group flex gap-4 border-b border-line py-4 last:border-b-0">
      <Link to={`/book/${book.id}`} className="shrink-0" tabIndex={-1} aria-hidden>
        <div className="ring-warm h-[88px] w-16 overflow-hidden rounded-[3px] bg-arena">
          {cover ? (
            <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-display text-lg text-ink-muted/60">
                {book.title.slice(0, 1)}
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={`/book/${book.id}`}
          className="font-display line-clamp-2 text-[19px] leading-snug text-ink"
        >
          {book.title}
        </Link>
        <p className="mt-0.5 truncate text-[13px] text-ink-muted">{book.authors.join(', ')}</p>

        <div className="mt-2 flex items-center gap-2">
          <RatingStars value={book.rating} />
          {book.review && (
            <span className="truncate text-[12px] italic text-ink-muted">«{book.review}»</span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center justify-between py-0.5">
        <button
          type="button"
          aria-label={book.isFavorite ? t('Quitar de favoritos') : t('Marcar como favorito')}
          aria-pressed={book.isFavorite}
          onClick={() => onToggleFavorite(book)}
          className="rounded-full p-1.5 transition-colors hover:bg-arena/60"
        >
          <Heart
            size={15}
            className={book.isFavorite ? 'fill-terracotta text-terracotta' : 'text-ink-muted/70'}
          />
        </button>
        <button
          type="button"
          aria-label={t('Borrar {{title}}', { title: book.title })}
          onClick={() => onDelete(book)}
          className="rounded-full p-1.5 text-ink-muted/40 opacity-0 transition hover:bg-arena/60 hover:text-ink-muted focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </li>
  )
}
