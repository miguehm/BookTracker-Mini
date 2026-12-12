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
    <div role="tablist" className="flex gap-1 rounded-xl bg-arena/40 p-1">
      {(Object.keys(LABELS) as ReadingStatus[]).map((status) => (
        <button
          key={status}
          role="tab"
          type="button"
          aria-selected={value === status}
          onClick={() => onChange(status)}
          className={[
            'flex-1 rounded-lg px-3 py-2 text-sm transition',
            value === status ? 'bg-surface font-medium text-ink shadow-sm' : 'text-ink-muted',
          ].join(' ')}
        >
          {t(LABELS[status])}
          <span className="ml-1.5 text-xs text-ink-muted">{counts[status]}</span>
        </button>
      ))}
    </div>
  )
}
