import { Money } from '#/components/app/money'
import { Panel } from '#/components/app/page'
import { EmptyState } from '#/components/app/states'
import type { SavingsLedgerEntry } from '#/lib/api'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function directionSign(direction: string, amount: number) {
  const signed = direction === 'OUT' ? -amount : amount
  return signed
}

/** Plain names for where a movement came from. Unknown codes fall back to their own words. */
const SOURCE_LABELS: Record<string, string> = {
  ORIGIN: 'Starting amount',
  MANUAL: 'Manual entry',
  ADJUSTMENT: 'Adjustment',
  INCOME_ONE_TIME: 'Income',
  INCOME_LOG: 'Income',
  RECURRING_INCOME: 'Recurring income',
  EXPENSE_ONE_TIME: 'Expense',
  EXPENSE_LOG: 'Expense',
  RECURRING_EXPENSE: 'Recurring expense',
  TRANSFER: 'Transfer',
  CONTRIBUTION: 'Contribution',
  EMI: 'Instalment',
  ASSET_EMI: 'Asset instalment',
  DEBT_EMI: 'Debt instalment',
  DEBT_PART_PAYMENT: 'Debt part payment',
  DEBT_PRINCIPAL: 'Debt principal',
  DEFAULT_SETTLEMENT: 'Settlement',
  INSURANCE_PREMIUM: 'Insurance premium',
  INVESTMENT_CONTRIB: 'Investment',
  INVESTMENT_MATURITY: 'Investment maturity',
  SAVINGS_PLAN: 'Savings plan',
  GOAL_CONTRIB: 'Goal',
}

function sourceLabel(sourceType: string) {
  const known = SOURCE_LABELS[sourceType]
  if (known) return known
  const words = sourceType.replace(/_/g, ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function LedgerTable({
  items,
  currency,
  emptyMessage = 'No movements yet',
}: {
  items: SavingsLedgerEntry[]
  currency?: string
  emptyMessage?: string
}) {
  if (items.length === 0) {
    return (
      <EmptyState title={emptyMessage}>
        Income and expenses are listed here as they are recorded.
      </EmptyState>
    )
  }

  return (
    <Panel padded={false}>
      <table className="tbl">
        <thead>
          <tr>
            <th scope="col" className="max-sm:hidden">Date</th>
            <th scope="col" className="max-sm:pl-4">What</th>
            <th scope="col" className="max-sm:hidden">Source</th>
            <th scope="col" className="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((entry) => {
            const signed = directionSign(entry.direction, Number(entry.amount))
            const source = sourceLabel(entry.sourceType)
            return (
              <tr key={entry.id}>
                <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                  {formatDate(entry.occurredAt)}
                </td>
                {/* On a phone this cell carries the date and source on its second line. */}
                <td className="w-full max-w-0 max-sm:pl-4">
                  {entry.description ? (
                    <span className="block truncate font-medium">{entry.description}</span>
                  ) : (
                    <span className="block truncate text-muted-foreground">No description</span>
                  )}
                  <span className="block truncate text-xs text-muted-foreground sm:hidden">
                    {formatDate(entry.occurredAt)}, {source}
                  </span>
                </td>
                <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">{source}</td>
                <td className="num">
                  <Money value={signed} currency={currency} signed className="font-medium" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Panel>
  )
}
