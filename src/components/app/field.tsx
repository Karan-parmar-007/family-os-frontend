import { useId } from 'react'
import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'

/**
 * A form field: label above, control, then help or the error. Pass a render
 * function to receive the ids that tie the label and messages to the control.
 */
export function Field({
  label,
  help,
  error,
  optional,
  className,
  children,
}: {
  label: ReactNode
  help?: ReactNode
  error?: ReactNode
  optional?: boolean
  className?: string
  children: (ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode
}) {
  const id = useId()
  const messageId = `${id}-msg`
  const message = error || help
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-foreground">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-muted-foreground">Optional</span>}
      </label>
      {children({ id, describedBy: message ? messageId : undefined, invalid: Boolean(error) })}
      {message && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn('mt-1.5 text-xs', error ? 'text-negative' : 'text-muted-foreground')}
        >
          {message}
        </p>
      )}
    </div>
  )
}
