import type { ReactNode } from 'react'
import { ListPanel, ListRow } from '#/components/app/list'
import { Money } from '#/components/app/money'
import { Section } from '#/components/app/page'
import { Stat, StatRow } from '#/components/app/stat'
import type { UpcomingItem, UpcomingResponse } from '#/lib/api'
import { useLedgerMoney } from '#/hooks/use-ledger-money'

const DAY_MS = 86_400_000

const TYPE_LABELS: Record<string, string> = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
  DEBT_EMI: 'Debt instalment',
  INSURANCE_PREMIUM: 'Insurance premium',
  PLAN_CONTRIB: 'Savings plan',
  GOAL_CONTRIB: 'Goal',
}

function typeLabel(type: string) {
  const known = TYPE_LABELS[type]
  if (known) return known
  const words = type.replace(/_/g, ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function startOfDay(date: Date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function daysFromToday(date: Date, today: Date) {
  return Math.round((startOfDay(date).getTime() - today.getTime()) / DAY_MS)
}

/** "today", "tomorrow", "in 5 days"; nothing once the date alone says it better. */
function whenLabel(days: number) {
  if (days < -1) return `${-days} days ago`
  if (days === -1) return 'yesterday'
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days <= 14) return `in ${days} days`
  return null
}

function dateLabel(date: Date, today: Date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

/** This week (through Sunday), the rest of this month, then one group per month. */
function groupFor(date: Date, today: Date): { key: string; label: string } {
  const days = daysFromToday(date, today)
  if (days < 0) return { key: 'past', label: 'Before today' }
  const daysLeftInWeek = (7 - today.getDay()) % 7
  if (days <= daysLeftInWeek) return { key: 'week', label: 'This week' }
  const sameYear = date.getFullYear() === today.getFullYear()
  if (sameYear && date.getMonth() === today.getMonth()) {
    return { key: 'month', label: 'Later this month' }
  }
  return {
    key: `${date.getFullYear()}-${date.getMonth()}`,
    label: date.toLocaleDateString(undefined, {
      month: 'long',
      year: sameYear ? undefined : 'numeric',
    }),
  }
}

/**
 * Totals for the whole period, as the server reports them (they cover every
 * page, not only the rows on screen). Draws nothing when the server sends none.
 */
export function UpcomingTotals({
  data,
  days,
}: {
  data: UpcomingResponse | undefined
  days: number
}) {
  const money = useLedgerMoney()
  const totals = data as
    | (UpcomingResponse & { totalIn?: number | string; totalOut?: number | string })
    | undefined
  if (totals?.totalIn == null || totals.totalOut == null) return null
  const totalIn = Number(totals.totalIn)
  const totalOut = Number(totals.totalOut)
  if (Number.isNaN(totalIn) || Number.isNaN(totalOut)) return null

  return (
    <StatRow>
      <Stat label={`In, next ${days} days`} value={money.format(totalIn)} />
      <Stat label={`Out, next ${days} days`} value={money.format(totalOut)} />
      <Stat
        className="max-sm:col-span-2"
        label="Net"
        value={<Money value={totalIn - totalOut} signed />}
      />
    </StatRow>
  )
}

/** Upcoming items grouped by when they fall, in the order the server sent them. */
export function UpcomingGroups({
  items,
  showPersonalTag = false,
  rowActions,
}: {
  items: UpcomingItem[]
  /** Mark rows that belong to the person rather than the household. */
  showPersonalTag?: boolean
  rowActions?: (item: UpcomingItem) => ReactNode
}) {
  const today = startOfDay(new Date())
  const groups: { key: string; label: string; rows: { item: UpcomingItem; index: number }[] }[] = []
  items.forEach((item, index) => {
    const group = groupFor(new Date(item.date), today)
    let bucket = groups.find((candidate) => candidate.key === group.key)
    if (!bucket) {
      bucket = { ...group, rows: [] }
      groups.push(bucket)
    }
    bucket.rows.push({ item, index })
  })

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <Section key={group.key} title={group.label}>
          <ListPanel>
            {group.rows.map(({ item, index }) => {
              const date = new Date(item.date)
              const amount = Number(item.amount || 0)
              const kind = typeLabel(item.type)
              return (
                <ListRow
                  key={`${item.sourceId}-${item.date}-${index}`}
                  title={item.name}
                  meta={
                    <span>
                      {showPersonalTag && item.isPersonal ? `${kind}, personal` : kind},{' '}
                      <time dateTime={item.date} title={date.toLocaleString()}>
                        {dateLabel(date, today)}
                      </time>
                    </span>
                  }
                  value={<Money value={item.direction === 'IN' ? amount : -amount} signed />}
                  valueHint={whenLabel(daysFromToday(date, today))}
                  actions={rowActions?.(item)}
                />
              )
            })}
          </ListPanel>
        </Section>
      ))}
    </div>
  )
}
