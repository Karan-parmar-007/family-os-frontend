import { useParams } from '@tanstack/react-router'
import { useCurrencies } from '#/hooks/api/use-currencies'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { useFamilies } from '#/hooks/api/use-families'
import { useScope } from '#/hooks/use-scope'
import { crossRate } from '#/lib/currency-math'
import { formatCurrency } from '#/lib/format'

/**
 * Money for the ledger on screen. The ledger comes from the URL: a personal
 * route or scope is the viewer's own ledger, otherwise the family in the path.
 * Pass `source` for a row kept in another currency.
 */
export function useLedgerMoney(source?: string) {
  const { scope } = useScope()
  const { familyId } = useParams({ strict: false }) as { familyId?: string }
  const { data: user } = useCurrentUser()
  const { data: families } = useFamilies()
  const { rates } = useCurrencies()

  const preferred = user?.personal_currency
  const ledger =
    scope.kind === 'personal' || !familyId
      ? preferred
      : families?.items.find((family) => family.id === familyId)?.currency
  const from = source ?? ledger
  const rate = from && preferred ? crossRate(from, preferred, rates) : null
  // Without a rate, keep the original amount and its own currency.
  const display = rate === null ? from : preferred

  return {
    ledger: from,
    display,
    rate,
    converted: Boolean(from && display && from !== display),
    /** The number in the display currency, for sums and charts. */
    toDisplay: (value: number) => value * (rate ?? 1),
    format: (value: number, opts: { compact?: boolean } = {}) =>
      display ? formatCurrency(value * (rate ?? 1), { ...opts, currency: display }) : '—',
    /** The stored amount in its own currency, for form help and errors. */
    formatLedger: (value: number) => (from ? formatCurrency(value, { currency: from }) : '—'),
  }
}
