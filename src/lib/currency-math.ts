export type RateMap = Record<string, number>

/** Units of `to` for one unit of `from`; null when either rate is missing. */
export function crossRate(from: string, to: string, rates: RateMap): number | null {
  if (from === to) return 1
  const fromUsd = rates[from]
  const toUsd = rates[to]
  if (!fromUsd || !toUsd) return null
  return fromUsd / toUsd
}
