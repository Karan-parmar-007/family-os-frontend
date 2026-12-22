import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'

/** A sheet of rows divided by hairlines. Use for records that read as a ledger. */
export function ListPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={cn(
        'divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-card shadow-card',
        className,
      )}
    >
      {children}
    </ul>
  )
}

/**
 * One record: what it is on the left, its amount on the right, row actions
 * last. The text block shrinks and truncates; the amount never wraps.
 */
export function ListRow({
  title,
  meta,
  value,
  valueHint,
  actions,
  leading,
  onClick,
  className,
}: {
  title: ReactNode
  meta?: ReactNode
  value?: ReactNode
  valueHint?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  onClick?: () => void
  className?: string
}) {
  const body = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {meta && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {meta}
          </span>
        )}
      </span>
      {(value || valueHint) && (
        <span className="shrink-0 text-right">
          {value && <span className="block text-sm font-medium">{value}</span>}
          {valueHint && (
            <span className="block text-xs text-muted-foreground">{valueHint}</span>
          )}
        </span>
      )}
    </>
  )
  return (
    <li className={cn('flex items-center gap-1 pr-2', className)}>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-paper"
        >
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">{body}</div>
      )}
      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </li>
  )
}
