import { useLedgerMoney } from '#/hooks/use-ledger-money'

/** Says when the figures on screen are converted from the ledger's own currency. */
export function LedgerCurrencyNote() {
  const money = useLedgerMoney()
  if (!money.converted || !money.ledger || !money.display || money.rate == null) return null
  const rate = money.rate >= 1 ? money.rate.toFixed(2) : money.rate.toPrecision(4)
  return (
    <p className="mb-4 text-xs text-muted-foreground">
      Shown in {money.display}. This ledger is kept in {money.ledger} (1 {money.ledger} = {rate}{' '}
      {money.display}).
    </p>
  )
}
