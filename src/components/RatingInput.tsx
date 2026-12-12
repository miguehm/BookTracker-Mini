import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface RatingInputProps {
  value: number | null
  onChange: (value: number | null) => void
}

export function RatingInput({ value, onChange }: RatingInputProps) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value != null && n <= value

        return (
          <button
            key={n}
            type="button"
            aria-label={t(n === 1 ? '{{n}} estrella' : '{{n}} estrellas', { n })}
            aria-pressed={filled}
            onClick={() => onChange(filled && n === value ? null : n)}
            className="rounded p-1"
          >
            <Star size={22} className={filled ? 'fill-miel text-miel' : 'text-line'} />
          </button>
        )
      })}
    </div>
  )
}
