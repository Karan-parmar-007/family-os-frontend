import { useQuery } from '@tanstack/react-query'
import { currenciesApi } from '#/lib/api/endpoints/currencies'
import type { RateMap } from '#/lib/currency-math'

export function useCurrencies() {
  const query = useQuery({
    queryKey: ['currencies'],
    queryFn: () => currenciesApi.list(),
    staleTime: 5 * 60 * 1000,
  })
  const items = query.data?.items ?? []
  const rates: RateMap = {}
  for (const item of items) {
    const rate = Number(item.rateToUsd)
    if (rate > 0) rates[item.code] = rate
  }
  return { ...query, items, rates }
}
