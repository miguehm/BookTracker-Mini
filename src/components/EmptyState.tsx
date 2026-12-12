import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  hint?: string
  action?: ReactNode
}

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span aria-hidden className="mb-5 block h-px w-10 bg-line" />
      <p className="font-display text-[26px] leading-tight text-ink">{title}</p>
      {hint && <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-ink-muted">{hint}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
