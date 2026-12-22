import { cn } from '#/lib/utils.ts'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="skeleton" aria-hidden className={cn('skeleton', className)} {...props} />
}

export { Skeleton }
