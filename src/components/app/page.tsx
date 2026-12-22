import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'

/**
 * Title row for a screen: what this is, one line of help, and its actions.
 * Actions wrap under the title on a phone and stretch to full width there.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        'mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-[1.625rem] leading-tight sm:text-[1.875rem]">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-[60ch] text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:[&>*]:flex-1">
          {actions}
        </div>
      )}
    </header>
  )
}

/** A titled block of a screen. Sections are separated by space, not boxes. */
export function Section({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('min-w-0', className)}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            {title && <h2 className="text-lg leading-snug">{title}</h2>}
            {description && (
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

/** The one surface: a cotton sheet with a hairline edge. Never nest one inside another. */
export function Panel({
  children,
  className,
  padded = true,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-[8px] border border-border bg-card shadow-card',
        padded && 'p-4 sm:p-5',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Vertical rhythm between the blocks of a screen. */
export function Stack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-8 sm:space-y-10', className)}>{children}</div>
}

/** Filters above a list: one row on desktop, a tidy grid on a phone. */
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mb-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end sm:gap-3 [&>*]:min-w-0 sm:[&>*]:w-auto',
        className,
      )}
    >
      {children}
    </div>
  )
}
