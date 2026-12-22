import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { MoneyEntryDialog } from '#/components/money/money-entry-dialog'
import { useFamilyMembers } from '#/hooks/api/use-families'
import type { MoneyKind } from '#/hooks/api/use-money'
import { MonthBars } from '#/components/charts/month-bars'
import { SplitBar } from '#/components/charts/split-bar'
import { Money } from '#/components/app/money'
import { PageHeader, Panel, Section } from '#/components/app/page'
import { ErrorState, SkeletonBlock } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { useOverview } from '#/hooks/api/use-overview'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { cn } from '#/lib/utils'

const DAY_MS = 86_400_000

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

/** "today", "tomorrow", "in 5 days", or the date once it is more than two weeks out. */
function dueLabel(iso: string) {
  const due = new Date(iso)
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const days = Math.round((new Date(due).setHours(0, 0, 0, 0) - start.getTime()) / DAY_MS)
  if (days <= 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days <= 14) return `in ${days} days`
  return shortDate(iso)
}

function MonthFigure({
  label,
  value,
  previous,
  tone,
}: {
  label: string
  value: number
  previous: number
  tone?: 'positive' | 'negative'
}) {
  const money = useLedgerMoney()
  return (
    // Phone: label left, amounts right, one figure per line. Wider: three columns.
    <div className="grid min-w-0 grid-cols-[1fr_auto] items-baseline gap-x-4 sm:block">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'fig text-right text-base font-semibold sm:mt-0.5 sm:text-left sm:text-xl',
          tone === 'positive' && 'text-positive',
          tone === 'negative' && 'text-negative',
        )}
      >
        {money.format(value)}
      </dd>
      <dd className="fig col-span-2 text-right text-xs text-muted-foreground sm:text-left">
        {money.format(previous)} last month
      </dd>
    </div>
  )
}

export function LedgerHome({
  scope,
  familyId,
  title,
  balance,
  balanceMissing,
}: {
  scope: 'FAMILY' | 'PERSONAL'
  familyId?: string
  title: string
  /** Kept for callers; the workspace name now sits in the top bar. */
  kicker?: string
  /** The pool balance from the savings endpoint, which is a real total. */
  balance: number | null | undefined
  balanceMissing?: boolean
}) {
  const overview = useOverview(scope, familyId)
  const money = useLedgerMoney()
  const data = overview.data
  const [entryKind, setEntryKind] = useState<MoneyKind | null>(null)
  const dialogFamilyId = scope === 'FAMILY' ? familyId : undefined
  const { data: membersData } = useFamilyMembers(dialogFamilyId || '')
  const members = membersData?.items ?? []

  const to = (page: 'savings' | 'income' | 'expenses' | 'debts' | 'upcoming', label: ReactNode) =>
    familyId ? (
      <Link to={`/${page}/$familyId`} params={{ familyId }} search={{ scope: 'family' }}>
        {label}
      </Link>
    ) : (
      <Link to={`/personal/${page}`}>{label}</Link>
    )

  const hasMonths = Boolean(data?.monthly.some((row) => row.income > 0 || row.expense > 0))

  return (
    <div>
      <PageHeader
        title={title}
        actions={
          <>
            <Button variant="outline" onClick={() => setEntryKind('INCOME')}>Add income</Button>
            <Button onClick={() => setEntryKind('EXPENSE')}>Add expense</Button>
          </>
        }
      />

      <div className="space-y-6 sm:space-y-8">
        {/* The balance, then this month against last. */}
        <Panel className="grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              {scope === 'FAMILY' ? 'Household balance' : 'Balance'}
            </p>
            {balanceMissing ? (
              <p className="mt-1 text-sm">
                Set the household balance so this figure is the pool you actually hold.{' '}
                {familyId && (
                  <Link
                    to="/savings/$familyId"
                    params={{ familyId }}
                    search={{ scope: 'family' }}
                    className="font-medium text-brand underline underline-offset-4"
                  >
                    Set savings
                  </Link>
                )}
              </p>
            ) : balance === undefined ? (
              <SkeletonBlock className="mt-2 h-10 w-56" />
            ) : (
              <p className="fig-hero mt-1 break-words text-[2rem] sm:text-[2.75rem]">
                {money.format(balance ?? 0)}
              </p>
            )}
            <p className="mt-2 text-sm">
              <span className="font-medium text-brand underline underline-offset-4">
                {to('savings', 'See the savings ledger')}
              </span>
            </p>
          </div>

          {overview.isPending ? (
            <div className="grid gap-4 sm:grid-cols-3" aria-hidden>
              <SkeletonBlock className="h-14" />
              <SkeletonBlock className="h-14" />
              <SkeletonBlock className="h-14" />
            </div>
          ) : data ? (
            <dl className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3 sm:gap-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <MonthFigure label="In this month" value={data.thisMonth.income} previous={data.lastMonth.income} />
              <MonthFigure label="Out this month" value={data.thisMonth.expense} previous={data.lastMonth.expense} />
              <MonthFigure
                label="Net"
                value={data.thisMonth.net}
                previous={data.lastMonth.net}
                tone={data.thisMonth.net < 0 ? 'negative' : 'positive'}
              />
            </dl>
          ) : null}
        </Panel>

        {overview.isError && (
          <ErrorState title="The month totals could not be loaded" onRetry={() => void overview.refetch()}>
            The balance above is current. The charts and lists below need another try.
          </ErrorState>
        )}

        <div className="grid gap-6 sm:gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Section title="Income and expenses" description="Last six months">
            <Panel>
              {overview.isPending && <SkeletonBlock className="h-56 w-full" />}
              {data && !hasMonths && (
                <p className="py-6 text-sm text-muted-foreground">
                  Nothing recorded in the last six months.{' '}
                  <span className="font-medium text-brand underline underline-offset-4">
                    {to('income', 'Add income')}
                  </span>{' '}
                  to start the ledger.
                </p>
              )}
              {data && hasMonths && (
                <MonthBars
                  rows={data.monthly}
                  format={(value) => money.format(value)}
                  formatAxis={(value) => money.format(value, { compact: true })}
                />
              )}
            </Panel>
          </Section>

          <Section title="Where this month went" description="Expenses by category">
            <Panel>
              {overview.isPending && <SkeletonBlock className="h-56 w-full" />}
              {data && (
                <SplitBar
                  parts={data.expenseByCategory.map((part) => ({ name: part.name, total: part.total }))}
                  format={(value) => money.format(value)}
                  empty="No expenses recorded this month."
                />
              )}
            </Panel>
          </Section>
        </div>

        <div className="grid gap-6 sm:gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Section
            title="Latest entries"
            action={
              <Button variant="ghost" size="sm" asChild>
                {to('expenses', 'All expenses')}
              </Button>
            }
          >
            {overview.isPending && <SkeletonBlock className="h-72 w-full" />}
            {data && data.recent.length === 0 && (
              <Panel>
                <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
              </Panel>
            )}
            {data && data.recent.length > 0 && (
              <Panel padded={false}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Entry</th>
                      <th scope="col" className="max-sm:hidden">Category</th>
                      <th scope="col" className="max-sm:hidden">Date</th>
                      <th scope="col" className="num">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((entry) => (
                      <tr key={entry.id}>
                        <td className="max-w-0 w-full sm:w-auto sm:max-w-[16rem]">
                          <span className="block truncate font-medium">{entry.title}</span>
                          <span className="block truncate text-xs text-muted-foreground sm:hidden">
                            {shortDate(entry.occurredAt)}
                            {entry.categoryName ? `, ${entry.categoryName}` : ''}
                          </span>
                        </td>
                        <td className="text-muted-foreground max-sm:hidden">{entry.categoryName ?? 'Uncategorised'}</td>
                        <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                          {shortDate(entry.occurredAt)}
                        </td>
                        <td className="num">
                          <Money value={entry.kind === 'INCOME' ? entry.amount : -entry.amount} signed />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            )}
          </Section>

          <div className="space-y-6 sm:space-y-8">
            <Section
              title="Debts"
              action={
                <Button variant="ghost" size="sm" asChild>
                  {to('debts', 'Open debts')}
                </Button>
              }
            >
              {overview.isPending && <SkeletonBlock className="h-24 w-full" />}
              {data && (
                <Panel>
                  <dl>
                    <div className="min-w-0">
                      <dt className="text-sm text-muted-foreground">You owe</dt>
                      <dd className="fig mt-0.5 truncate text-lg font-semibold">
                        {money.format(data.debts.borrowedRemaining)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
                    {data.debts.openCount === 0
                      ? 'No open debts.'
                      : `${data.debts.openCount} open`}
                    {data.debts.overdueCount > 0 && (
                      <span className="font-medium text-negative">
                        , {data.debts.overdueCount} overdue
                      </span>
                    )}
                  </p>
                </Panel>
              )}
            </Section>

            <Section
              title="Coming up"
              action={
                <Button variant="ghost" size="sm" asChild>
                  {to('upcoming', 'See all')}
                </Button>
              }
            >
              {overview.isPending && <SkeletonBlock className="h-32 w-full" />}
              {data && data.upcoming.length === 0 && (
                <Panel>
                  <p className="text-sm text-muted-foreground">No recurring income or payments scheduled.</p>
                </Panel>
              )}
              {data && data.upcoming.length > 0 && (
                <Panel padded={false}>
                  <ul className="divide-y divide-border">
                    {data.upcoming.map((item) => (
                      <li key={item.ruleId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{item.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {item.kind === 'INCOME' ? 'Income' : 'Payment'} {dueLabel(item.nextRunAt)}
                          </span>
                        </span>
                        <Money
                          value={item.kind === 'INCOME' ? item.amount : -item.amount}
                          signed
                          className="shrink-0 font-medium"
                        />
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </Section>
          </div>
        </div>
      </div>

      {entryKind && (
        <MoneyEntryDialog
          mode={{ type: 'create' }}
          kind={entryKind}
          scope={scope}
          familyId={dialogFamilyId}
          members={members}
          onClose={() => setEntryKind(null)}
        />
      )}
    </div>
  )
}
