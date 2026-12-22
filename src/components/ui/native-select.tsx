import * as React from 'react'
import { ChevronDownIcon } from 'lucide-react'

import { cn } from '#/lib/utils.ts'

/**
 * A styled native `<select>`. Phones open their own picker, which is the
 * right control there; use this for short option lists in forms and filters.
 */
function NativeSelect({
  className,
  wrapperClassName,
  children,
  ...props
}: React.ComponentProps<'select'> & { wrapperClassName?: string }) {
  return (
    <span className={cn('relative block min-w-0', wrapperClassName)}>
      <select
        data-slot="native-select"
        className={cn(
          'h-10 w-full min-w-0 appearance-none pointer-coarse:h-11 truncate rounded-[6px] border border-input bg-cotton pl-3 pr-9 text-base text-foreground outline-2 outline-offset-[-3px] outline-transparent transition-[background-color] duration-150 hover:bg-secondary focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-destructive sm:text-sm',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  )
}

export { NativeSelect }
