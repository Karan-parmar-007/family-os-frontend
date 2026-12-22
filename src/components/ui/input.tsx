import * as React from 'react'

import { cn } from '#/lib/utils.ts'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-[6px] pointer-coarse:h-11 border border-input bg-cotton px-3 py-1 text-base text-foreground outline-2 outline-offset-[-3px] outline-transparent transition-[background-color] selection:bg-brand/25 selection:text-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground hover:bg-secondary disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm',
        'focus-visible:outline-focus',
        'aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
