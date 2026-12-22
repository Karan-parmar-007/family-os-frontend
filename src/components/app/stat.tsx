import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'

/**
 * A row of figures on one sheet, divided by hairlines. Two across on a
 * phone, all in one row from tablet up. Not a set of separate cards.
 */
export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        'grid grid-cols-2 overflow-hidden rounded-[8px] border border-border bg-card shadow-card sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none',
        // Hairlines between cells without doubling at the edges.
        '[&>*]:border-border max-sm:[&>*:last-child:nth-child(odd)]:col-span-2 max-sm:[&>*:nth-child(even)]:border-l max-sm:[&>*:nth-child(n+3)]:border-t sm:[&>*+*]:border-l',
        className,
      )}
    >
      {children}
    </dl>
  )
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
  className,
}: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  tone?: 'default' | 'positive' | 'negative'
  className?: string
}) {
  return (
    <div className={cn('min-w-0 px-4 py-3.5 sm:px-5 sm:py-4', className)}>
      <dt className="truncate text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'fig mt-1 truncate text-xl font-semibold sm:text-2xl',
          tone === 'positive' && 'text-positive',
          tone === 'negative' && 'text-negative',
        )}
      >
        {value}
      </dd>
      {hint && <dd className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</dd>}
    </div>
  )
}
