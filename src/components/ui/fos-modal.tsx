import { useState, useEffect } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { XIcon } from 'lucide-react'
import { cn } from '#/lib/utils'

/**
 * Backdrop for the app's form dialogs. On a phone the panel sits on the
 * bottom edge like a sheet; from tablet up it is centred. The page behind
 * does not scroll while it is open.
 */
export function FosModalOverlay({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  if (!mounted || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-ink/40 animate-in fade-in-0 duration-200',
        className,
      )}
      {...props}
    >
      <div className="flex min-h-full w-full items-end justify-center sm:items-center sm:px-6 sm:py-8">
        {children}
      </div>
    </div>,
    document.body,
  )
}

/**
 * The panel inside `FosModalOverlay`: title, optional help line, a close
 * button, scrolling body and a footer that stays in reach.
 */
export function FosModalPanel({
  title,
  description,
  onClose,
  footer,
  children,
  size = 'md',
  className,
}: {
  title: ReactNode
  description?: ReactNode
  onClose?: () => void
  footer?: ReactNode
  children: ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  useEffect(() => {
    if (!onClose) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        'flex max-h-[92dvh] w-full min-w-0 flex-col rounded-t-[12px] border border-border bg-card text-foreground shadow-xl animate-in duration-200 max-sm:slide-in-from-bottom sm:max-h-[min(90dvh,calc(100dvh-4rem))] sm:rounded-[12px] sm:zoom-in-95',
        size === 'sm' && 'sm:max-w-md',
        size === 'md' && 'sm:max-w-xl',
        size === 'lg' && 'sm:max-w-3xl',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1.5 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
          >
            <XIcon className="size-[1.1rem]" aria-hidden />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
        {children}
      </div>
      {footer && (
        <div className="form-actions border-t border-border px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
          {footer}
        </div>
      )}
    </div>
  )
}
