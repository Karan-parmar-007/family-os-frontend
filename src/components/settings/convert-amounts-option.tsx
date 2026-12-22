import { useId } from 'react'
import { Switch } from '#/components/ui/switch'
import { useCurrencies } from '#/hooks/api/use-currencies'
import { crossRate } from '#/lib/currency-math'
import { formatCurrency } from '#/lib/format'
import { cn } from '#/lib/utils'

type Props = {
  from: string
  to: string
  sample: number | null
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/** Asks whether stored amounts should change when a ledger's currency changes. */
export function ConvertAmountsOption({ from, to, sample, checked, onCheckedChange }: Props) {
  const id = useId()
  const { rates } = useCurrencies()
  const rate = crossRate(from, to, rates)
  const missing = rate === null
  const on = checked && !missing

  let detail: string
  if (missing) {
    detail = `There is no exchange rate from ${from} to ${to}, so amounts cannot be updated.`
  } else if (on) {
    const rateText = rate >= 1 ? rate.toFixed(2) : rate.toPrecision(4)
    const change =
      sample != null
        ? `${formatCurrency(sample, { currency: from })} becomes ${formatCurrency(sample * rate, { currency: to })}, at 1 ${from} = ${rateText} ${to}. `
        : ''
    detail = `${change}Every amount in this ledger is updated.`
  } else {
    const change =
      sample != null
        ? `${formatCurrency(sample, { currency: from })} becomes ${formatCurrency(sample, { currency: to })}. `
        : ''
    detail = `Only the currency label changes. ${change}Use this if the amounts were already in ${to}.`
  }

  return (
    <div className="flex min-h-11 items-start justify-between gap-4 sm:col-span-2">
      <label htmlFor={id} className={cn('min-w-0 flex-1', !missing && 'cursor-pointer')}>
        <span className="block text-sm font-medium text-foreground">Update according to the currency chosen</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
      </label>
      <Switch
        id={id}
        disabled={missing}
        checked={on}
        onCheckedChange={onCheckedChange}
        className="relative mt-0.5 shrink-0 after:absolute after:-inset-3.5"
      />
    </div>
  )
}
