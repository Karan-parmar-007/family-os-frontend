/** Parts of one total as a single segmented bar, with the amounts listed beneath. */

export interface SplitPart {
  name: string
  total: number
}

// Fixed order, never cycled: a seventh part and beyond fold into "Other".
const SERIES = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
]
const OTHER = 'var(--chart-other)'

export function SplitBar({
  parts,
  format,
  empty,
}: {
  parts: SplitPart[]
  format: (value: number) => string
  empty: string
}) {
  const sorted = [...parts].filter((part) => part.total > 0).sort((a, b) => b.total - a.total)
  const total = sorted.reduce((sum, part) => sum + part.total, 0)
  if (total <= 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>
  }
  const head = sorted.slice(0, SERIES.length)
  const rest = sorted.slice(SERIES.length)
  const shown = [
    ...head.map((part, index) => ({ ...part, color: SERIES[index] })),
    ...(rest.length
      ? [{ name: 'Other', total: rest.reduce((sum, part) => sum + part.total, 0), color: OTHER }]
      : []),
  ]
  const share = (value: number) => `${Math.round((value / total) * 100)}%`

  return (
    <div>
      <div
        className="flex h-2 gap-0.5"
        role="img"
        aria-label={shown.map((part) => `${part.name} ${format(part.total)}, ${share(part.total)}`).join('; ')}
      >
        {shown.map((part) => (
          <div
            key={part.name}
            title={`${part.name}: ${format(part.total)} (${share(part.total)})`}
            className="h-full min-w-1 rounded-full"
            style={{ flexGrow: part.total, flexBasis: 0, background: part.color }}
          />
        ))}
      </div>
      <ul className="mt-4 divide-y divide-border">
        {shown.map((part) => (
          <li key={part.name} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2.5 text-foreground">
              <span aria-hidden className="inline-block size-2.5 shrink-0 rounded-[2px]" style={{ background: part.color }} />
              <span className="truncate">{part.name}</span>
            </span>
            <span className="flex shrink-0 items-baseline gap-3">
              <span className="fig w-10 text-right text-xs text-muted-foreground">{share(part.total)}</span>
              <span className="fig font-medium">{format(part.total)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
