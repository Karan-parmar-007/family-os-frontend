import * as React from 'react'

import { cn } from '#/lib/utils.ts'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full resize-y rounded-[6px] border border-input bg-cotton px-3 py-2 text-base text-foreground outline-2 outline-offset-[-3px] outline-transparent transition-[background-color] placeholder:text-muted-foreground hover:bg-secondary focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-destructive sm:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
