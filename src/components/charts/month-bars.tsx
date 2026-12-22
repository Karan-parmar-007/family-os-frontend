import { useEffect, useRef, useState } from 'react'
import { ChartTooltip, TooltipRow } from './chart-tooltip'

/** Income against expenses, one pair of bars per month. Values are the ledger's. */

export interface MonthPoint {
  month: string
  income: number
  expense: number
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function monthLabel(month: string) {
  return MONTHS[Number(month.slice(5, 7)) - 1] ?? month
}

/** A round axis ceiling just above the largest value: 1, 2, 2.5 or 5 times a power of ten. */
function niceCeil(value: number) {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const unit = value / power
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10
  return nice * power
}

/** Bar with a rounded top and a square foot on the baseline. */
function barPath(x: number, y: number, width: number, height: number) {
  if (height <= 0) return ''
  const r = Math.min(4, width / 2, height)
  return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`
}

export function MonthBars({
  rows,
  format,
  formatAxis,
}: {
  rows: MonthPoint[]
  /** Full amount, for tooltips and the table. */
  format: (value: number) => string
  /** Compact amount, for axis ticks. */
  formatAxis: (value: number) => string
}) {
  const [active, setActive] = useState<number | null>(null)
  // Drawn at the frame's real width so type stays at its set size on a phone
  // instead of shrinking with a scaled drawing.
  const frame = useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    const node = frame.current
    if (!node) return
    const measure = () => setWidth(Math.max(260, Math.round(node.clientWidth)))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const height = 220
  const left = 48
  const right = 8
  const top = 12
  const baseline = 184
  const plot = baseline - top
  const max = niceCeil(Math.max(1, ...rows.flatMap((row) => [row.income, row.expense])))
  const slot = (width - left - right) / Math.max(rows.length, 1)
  const bar = Math.min(24, Math.max(6, slot * 0.26))
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const current = active === null ? null : rows[active]

  return (
    <figure className="m-0">
      <figcaption className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-[2px] bg-chart-in" />
          Income
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-[2px] bg-chart-out" />
          Expenses
        </span>
      </figcaption>

      <div ref={frame} className="relative" onPointerLeave={() => setActive(null)}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block max-w-full"
          role="img"
          aria-label="Income and expenses by month. The same figures are in the table that follows."
        >
          {ticks.map((step) => {
            const y = baseline - step * plot
            return (
              <g key={step}>
                <line x1={left} x2={width - right} y1={y} y2={y} stroke="var(--chart-grid)" strokeWidth="1" />
                <text
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--hm-muted)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatAxis(max * step)}
                </text>
              </g>
            )
          })}
          {rows.map((row, index) => {
            const x0 = left + index * slot
            const pairWidth = bar * 2 + 2
            const x = x0 + (slot - pairWidth) / 2
            const incomeH = (row.income / max) * plot
            const expenseH = (row.expense / max) * plot
            const isActive = active === index
            return (
              <g key={row.month}>
                {isActive && (
                  <rect x={x0 + 2} y={top - 4} width={slot - 4} height={plot + 4} rx="4" fill="var(--hm-paper-2)" />
                )}
                <path d={barPath(x, baseline - incomeH, bar, incomeH)} fill="var(--chart-in)" />
                <path d={barPath(x + bar + 2, baseline - expenseH, bar, expenseH)} fill="var(--chart-out)" />
                <text
                  x={x0 + slot / 2}
                  y={baseline + 18}
                  textAnchor="middle"
                  fontSize="12"
                  fill={isActive ? 'var(--hm-ink)' : 'var(--hm-muted)'}
                >
                  {monthLabel(row.month)}
                </text>
                {/* The whole month column is the hit target, not the thin bars. */}
                <rect
                  x={x0}
                  y={0}
                  width={slot}
                  height={height}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${monthLabel(row.month)}: income ${format(row.income)}, expenses ${format(row.expense)}`}
                  onPointerEnter={() => setActive(index)}
                  onPointerDown={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  style={{ outlineOffset: -2 }}
                />
              </g>
            )
          })}
        </svg>
        {current && active !== null && (
          <ChartTooltip
            x={((left + active * slot + slot / 2) / width) * 100}
            y={4}
            title={`${monthLabel(current.month)} ${current.month.slice(0, 4)}`}
          >
            <TooltipRow color="var(--chart-in)" label="Income" value={format(current.income)} />
            <TooltipRow color="var(--chart-out)" label="Expenses" value={format(current.expense)} />
            <TooltipRow label="Net" value={format(current.income - current.expense)} />
          </ChartTooltip>
        )}
      </div>

      <details className="mt-2 text-sm">
        <summary className="inline-flex min-h-9 cursor-pointer items-center rounded-[6px] px-1 text-muted-foreground hover:text-foreground">
          Show as a table
        </summary>
        <div className="tbl-wrap mt-2 rounded-[8px] border border-border">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" className="num">Income</th>
                <th scope="col" className="num">Expenses</th>
                <th scope="col" className="num">Net</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.month}>
                  <td>{monthLabel(row.month)} {row.month.slice(0, 4)}</td>
                  <td className="num fig">{format(row.income)}</td>
                  <td className="num fig">{format(row.expense)}</td>
                  <td className="num fig">{format(row.income - row.expense)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
