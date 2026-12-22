import { useLedgerMoney } from '#/hooks/use-ledger-money'

/** The currency an amount is typed in, and its value in the viewer's currency when those differ. */
export function AmountHint({ value, currency }: { value: string; currency?: string }) {
  const money = useLedgerMoney(currency)
  const amount = Number(value)
  const code = money.ledger
  if (!code) return null
  if (money.converted && Number.isFinite(amount) && amount > 0) {
    return (
      <>
        In {code}, about {money.format(amount)}
      </>
    )
  }
  return <>In {code}</>
}
