import type { ReactNode } from 'react'
import { Panel } from '#/components/app/page'
import { SkeletonBlock } from '#/components/app/states'

/**
 * The pool balance: one large figure, the line that explains how it moves,
 * and the fact that sits beside it (starting amount, currency).
 */
export function BalancePanel({
  label,
  balance,
  note,
  asideLabel,
  aside,
}: {
  label: string
  /** The formatted balance, or a plain sentence when there is none to show. */
  balance: ReactNode
  note?: ReactNode
  asideLabel: string
  aside: ReactNode
}) {
  return (
    <Panel className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        {balance}
        {note && <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">{note}</p>}
      </div>
      {/* Phone: label left, value right under a hairline. Wider: a column beside the balance. */}
      <dl className="grid min-w-0 grid-cols-[1fr_auto] items-baseline gap-x-4 border-t border-border pt-4 sm:block sm:border-l sm:border-t-0 sm:py-1 sm:pl-8">
        <dt className="text-sm text-muted-foreground">{asideLabel}</dt>
        <dd className="fig text-right text-base font-semibold sm:mt-0.5 sm:text-left sm:text-xl">
          {aside}
        </dd>
      </dl>
    </Panel>
  )
}

/** The large figure inside `BalancePanel`. */
export function BalanceFigure({ children }: { children: ReactNode }) {
  return <p className="fig-hero mt-1 break-words text-[2rem] sm:text-[2.75rem]">{children}</p>
}

export function BalancePanelSkeleton() {
  return (
    <Panel className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8">
      <div className="space-y-3" aria-hidden>
        <SkeletonBlock className="h-3.5 w-28" />
        <SkeletonBlock className="h-10 w-56 max-w-full" />
        <SkeletonBlock className="h-3.5 w-72 max-w-full" />
      </div>
      <SkeletonBlock className="h-12 w-full sm:w-36" />
    </Panel>
  )
}
