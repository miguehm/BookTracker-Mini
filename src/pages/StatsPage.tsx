import { useLiveQuery } from 'dexie-react-hooks'
import { getStats } from '@/db/books'

export function StatsPage() {
  const stats = useLiveQuery(() => getStats(), [])

  const cards = [
    { label: 'Leídos', value: stats?.finished ?? 0 },
    { label: 'Leyendo', value: stats?.reading ?? 0 },
    { label: 'Por leer', value: stats?.toRead ?? 0 },
    {
      label: 'Promedio',
      value: stats?.averageRating == null ? '—' : stats.averageRating.toFixed(1),
    },
  ]

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-4 text-2xl font-semibold">Estadísticas</h1>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-3xl font-semibold tabular-nums">{card.value}</p>
            <p className="mt-1 text-sm text-ink-muted">{card.label}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-ink-muted">
        {stats?.favorites ?? 0} en favoritos · {stats?.total ?? 0} en total
      </p>
    </div>
  )
}
