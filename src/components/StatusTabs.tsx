import { useTranslation } from 'react-i18next'
import type { ReadingStatus } from '@/db/schema'

const LABELS: Record<ReadingStatus, string> = {
  TO_READ: 'Por leer',
  READING: 'Leyendo',
  FINISHED: 'Terminados',
}

interface StatusTabsProps {
  value: ReadingStatus
  counts: Record<ReadingStatus, number>
  onChange: (status: ReadingStatus) => void
}

export function StatusTabs({ value, counts, onChange }: StatusTabsProps) {
  const { t } = useTranslation()
  return (
    <div role="tablist" className="flex gap-5 border-b border-line">
      {(Object.keys(LABELS) as ReadingStatus[]).map((status) => {
        const active = value === status
        return (
          <button
            key={status}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(status)}
            className={[
              'relative -mb-px pb-2.5 pt-1 text-sm transition-colors',
              active ? 'text-ink' : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            {t(LABELS[status])}
            <span className="ml-1.5 align-super text-[10px] tabular-nums text-ink-muted">
              {counts[status]}
            </span>
            <span
              aria-hidden
              className={[
                'absolute inset-x-0 -bottom-px h-0.5 transition-opacity',
                active ? 'bg-terracotta opacity-100' : 'opacity-0',
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}
