import { useId } from 'react'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { cn } from '#/lib/utils'

/** Frequencies the backend schedules on (see app/core/date_advance.py). */
export type Frequency =
  | 'DAILY'
  | 'WEEKLY'
  | 'BIWEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'HALF_YEARLY'
  | 'YEARLY'

export interface Schedule {
  frequency: Frequency
  everyN: number
}

const UNITS: { value: Frequency; one: string; many: string }[] = [
  { value: 'DAILY', one: 'day', many: 'days' },
  { value: 'WEEKLY', one: 'week', many: 'weeks' },
  { value: 'MONTHLY', one: 'month', many: 'months' },
  { value: 'QUARTERLY', one: 'quarter', many: 'quarters' },
  { value: 'HALF_YEARLY', one: 'half-year', many: 'half-years' },
  { value: 'YEARLY', one: 'year', many: 'years' },
]

export function toSchedule(frequency: string | null | undefined, everyN?: number | null): Schedule {
  const f = (frequency || 'MONTHLY').toUpperCase()
  if (f === 'BIWEEKLY') return { frequency: 'WEEKLY', everyN: 2 * (everyN || 1) }
  const known = UNITS.find((u) => u.value === f)
  return { frequency: known ? known.value : 'MONTHLY', everyN: Math.max(1, everyN || 1) }
}

export function frequencyLabel(frequency: string | null | undefined, everyN?: number | null): string {
  const s = toSchedule(frequency, everyN)
  const unit = UNITS.find((u) => u.value === s.frequency) ?? UNITS[2]
  if (s.everyN === 1) {
    const single: Record<Frequency, string> = {
      DAILY: 'Daily',
      WEEKLY: 'Weekly',
      BIWEEKLY: 'Every 2 weeks',
      MONTHLY: 'Monthly',
      QUARTERLY: 'Quarterly',
      HALF_YEARLY: 'Every 6 months',
      YEARLY: 'Yearly',
    }
    return single[s.frequency]
  }
  return `Every ${s.everyN} ${unit.many}`
}

/** Approximate occurrences per month, for "projected monthly" totals. */
export function perMonth(frequency: string | null | undefined, everyN?: number | null): number {
  const s = toSchedule(frequency, everyN)
  const base: Record<Frequency, number> = {
    DAILY: 30.44,
    WEEKLY: 4.35,
    BIWEEKLY: 2.17,
    MONTHLY: 1,
    QUARTERLY: 1 / 3,
    HALF_YEARLY: 1 / 6,
    YEARLY: 1 / 12,
  }
  return base[s.frequency] / s.everyN
}

export interface FrequencySelectorProps {
  value: Schedule
  onChange: (value: Schedule) => void
  label?: string
  className?: string
}

export function FrequencySelector({
  value,
  onChange,
  label = 'Repeats',
  className = '',
}: FrequencySelectorProps) {
  const id = useId()
  const unit = UNITS.find((u) => u.value === value.frequency) ?? UNITS[2]
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Every</span>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={value.everyN}
          onChange={(e) =>
            onChange({ ...value, everyN: Math.min(365, Math.max(1, parseInt(e.target.value, 10) || 1)) })
          }
          aria-describedby={`${id}-help`}
          className="fig w-20 shrink-0"
        />
        <NativeSelect
          aria-label="Period"
          value={value.frequency}
          onChange={(e) => onChange({ ...value, frequency: e.target.value as Frequency })}
          wrapperClassName="flex-1"
        >
          {UNITS.map((u) => (
            <option key={u.value} value={u.value}>
              {value.everyN === 1 ? u.one : u.many}
            </option>
          ))}
        </NativeSelect>
      </div>
      <p id={`${id}-help`} className="mt-1.5 text-xs text-muted-foreground">
        {frequencyLabel(value.frequency, value.everyN)}. Posts at 18:00 on each due date.
        {unit.value === 'MONTHLY' && ' Dates past the end of a short month land on its last day.'}
      </p>
    </div>
  )
}
