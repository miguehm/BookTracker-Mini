import { Star } from 'lucide-react'

interface RatingInputProps {
  value: number | null
  onChange: (value: number | null) => void
}

export function RatingInput({ value, onChange }: RatingInputProps) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value != null && n <= value

        return (
          <button
            key={n}
            type="button"
            aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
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
