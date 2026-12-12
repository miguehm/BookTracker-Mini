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
    <li className="flex gap-3 border-b border-line py-3 last:border-b-0">
      <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md bg-arena/60">
        {cover ? (
          <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <Link to={`/book/${book.id}`} className="block truncate font-medium">
          {book.title}
        </Link>
        <p className="truncate text-sm text-ink-muted">{book.authors.join(', ')}</p>

        <div className="mt-1 flex items-center gap-2">
          <RatingStars value={book.rating} />
          {book.review && <span className="truncate text-xs text-ink-muted">{book.review}</span>}
        </div>
      </div>

      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          aria-label={book.isFavorite ? t('Quitar de favoritos') : t('Marcar como favorito')}
          aria-pressed={book.isFavorite}
          onClick={() => onToggleFavorite(book)}
          className="rounded-full p-2 text-ink-muted hover:bg-arena/50"
        >
          <Heart size={16} className={book.isFavorite ? 'fill-terracotta text-terracotta' : ''} />
        </button>
        <button
          type="button"
          aria-label={t('Borrar {{title}}', { title: book.title })}
          onClick={() => onDelete(book)}
          className="rounded-full p-2 text-ink-muted hover:bg-arena/50"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </li>
  )
}
