import { Star } from 'lucide-react'

interface RatingStarsProps {
  value: number | null
  size?: number
}

export function RatingStars({ value, size = 14 }: RatingStarsProps) {
  if (value == null) return null

  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          aria-hidden
          className={n <= value ? 'fill-miel text-miel' : 'text-line'}
        />
      ))}
    </span>
  )
}
