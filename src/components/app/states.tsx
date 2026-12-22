import type { ReactNode } from 'react'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

/** Nothing here yet: say what belongs here and offer the one action that fills it. */
export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[8px] border border-dashed border-input bg-transparent px-5 py-8 text-center',
        className,
      )}
    >
      <p className="font-medium text-foreground">{title}</p>
      {children && (
        <p className="mx-auto mt-1 max-w-[46ch] text-sm text-muted-foreground">{children}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

/** A load failed: say what, and let the person try again. */
export function ErrorState({
  title = 'This could not be loaded',
  children,
  onRetry,
  className,
}: {
  title?: ReactNode
  children?: ReactNode
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn('rounded-[8px] border border-border bg-card px-5 py-6', className)}
    >
      <p className="font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {children ?? 'Check your connection and try again.'}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

/** Placeholder rows in the shape of a list that is loading. */
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'divide-y divide-border rounded-[8px] border border-border bg-card',
        className,
      )}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="skeleton h-3.5 w-2/5" />
            <div className="skeleton h-3 w-1/4" />
          </div>
          <div className="skeleton h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

/** Placeholder for a stat row that is loading. */
export function SkeletonStats({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-2 bg-card px-4 py-4 sm:px-5">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-6 w-28" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton', className)} />
}
