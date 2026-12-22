import type { ReactNode } from 'react'

/** The floating readout for a hovered or focused chart mark. Values lead, names follow. */
export function ChartTooltip({
  x,
  y,
  title,
  children,
}: {
  /** Position inside the chart's positioned wrapper, in percent of its width / px from top. */
  x: number
  y: number
  title: string
  children: ReactNode
}) {
  // Keep the box inside the frame near either edge.
  const anchor = x < 22 ? 'translate-x-0' : x > 78 ? '-translate-x-full' : '-translate-x-1/2'
  return (
    <div
      role="status"
      className={`pointer-events-none absolute z-10 min-w-36 rounded-[8px] border border-border bg-card px-3 py-2 text-xs shadow-lg ${anchor}`}
      style={{ left: `${x}%`, top: y }}
    >
      <p className="mb-1 font-medium text-foreground">{title}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

/** One series in a tooltip: a short stroke of its colour, its name, its value. */
export function TooltipRow({
  color,
  label,
  value,
}: {
  color?: string
  label: string
  value: string
}) {
  return (
    <p className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {color && (
          <span aria-hidden className="inline-block h-0.5 w-3 rounded-full" style={{ background: color }} />
        )}
        {label}
      </span>
      <span className="fig font-medium text-foreground">{value}</span>
    </p>
  )
}
