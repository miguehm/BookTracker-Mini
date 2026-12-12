import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { getStats } from '@/db/books'

export function StatsPage() {
  const { t } = useTranslation()
  const stats = useLiveQuery(() => getStats(), [])

  const average =
    stats?.averageRating == null ? '—' : stats.averageRating.toFixed(1).replace('.', ',')

  const rows = [
    { label: 'Leyendo', value: stats?.reading ?? 0 },
    { label: 'Por leer', value: stats?.toRead ?? 0 },
    { label: 'Promedio', value: average },
  ]

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-[32px] leading-none">{t('Estadísticas')}</h1>

      <section className="mt-8">
        <p className="overline">{t('Leídos')}</p>
        <p className="mt-1 font-display text-[64px] leading-none tabular-nums">
          {stats?.finished ?? 0}
        </p>
        <p className="mt-3 text-sm text-ink-muted">
          {t('{{favorites}} en favoritos · {{total}} en total', {
            favorites: stats?.favorites ?? 0,
            total: stats?.total ?? 0,
          })}
        </p>
        {(stats?.total ?? 0) > 0 && (stats?.finished ?? 0) === 0 && (
          <p className="mt-6 max-w-[34ch] text-sm leading-relaxed text-ink-muted">
            {t('Marca un libro como terminado y aquí empezará tu historial.')}
          </p>
        )}
      </section>

      <dl className="mt-8 border-t border-line">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between border-b border-line py-3"
          >
            <dt className="text-sm text-ink-muted">{t(row.label)}</dt>
            <dd className="font-display text-[22px] leading-none tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
