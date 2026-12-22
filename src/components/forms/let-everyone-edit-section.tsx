import { useId } from 'react'
import { Switch } from '#/components/ui/switch'
import { cn } from '#/lib/utils'

type Props = {
  allowed: boolean
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  allowedDescription?: string
  disallowedDescription?: string
}

/** A switch row: the words are the label, so tapping anywhere on them flips it. */
export function LetEveryoneEditSection({
  allowed,
  checked,
  onCheckedChange,
  allowedDescription = 'Any family member can update this later.',
  disallowedDescription = 'Only available when the full amount goes to this family only.',
}: Props) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-start justify-between gap-4">
      <label htmlFor={id} className={cn('min-w-0 flex-1', allowed && 'cursor-pointer')}>
        <span className="block text-sm font-medium text-foreground">Let everyone edit this</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {allowed ? allowedDescription : disallowedDescription}
        </span>
      </label>
      <Switch
        id={id}
        disabled={!allowed}
        checked={checked}
        onCheckedChange={onCheckedChange}
        // The switch is small; the pseudo-element gives it a finger-sized hit area.
        className="relative mt-0.5 shrink-0 after:absolute after:-inset-3.5"
      />
    </div>
  )
}
