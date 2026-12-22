import * as React from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '#/lib/utils.ts'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] text-sm font-medium whitespace-nowrap transition-[transform,background-color,color,box-shadow] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:outline-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-sm hover:bg-ink-2 active:translate-y-px',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-cotton text-foreground hover:bg-secondary active:translate-y-px',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-paper-3',
        ghost: 'text-foreground hover:bg-secondary',
        link: 'text-brand underline-offset-4 hover:underline',
      },
      size: {
        // Finger-sized on touch screens (44px), denser with a mouse.
        default: 'h-9 px-4 py-2 has-[>svg]:px-3 pointer-coarse:h-11',
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 pointer-coarse:h-9 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5 pointer-coarse:h-10',
        lg: 'h-10 rounded-[8px] px-6 has-[>svg]:px-4 pointer-coarse:h-12',
        icon: 'size-9 pointer-coarse:size-11',
        'icon-xs': "size-6 rounded-md pointer-coarse:size-9 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8 pointer-coarse:size-10',
        'icon-lg': 'size-10 pointer-coarse:size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
