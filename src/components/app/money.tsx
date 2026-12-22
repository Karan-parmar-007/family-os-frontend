import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { cn } from '#/lib/utils'

/**
 * An amount of money. `signed` shows direction: money in is green with a plus,
 * money out is plain ink with a minus. Without it the amount is neutral.
 * `currency` is the currency the value is stored in, when it is not the ledger on screen.
 */
export function Money({
  value,
  currency,
  signed = false,
  compact = false,
  className,
}: {
  value: number
  currency?: string
  signed?: boolean
  compact?: boolean
  className?: string
}) {
  const money = useLedgerMoney(currency)
  const text = money.format(Math.abs(value), { compact })
  if (!signed) {
    return (
      <span className={cn('fig', className)}>
        {value < 0 ? `−${text}` : text}
      </span>
    )
  }
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return (
    <span className={cn('fig', value > 0 && 'text-positive', className)}>
      {sign}
      {text}
    </span>
  )
}
