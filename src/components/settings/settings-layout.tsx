import type { ReactNode } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

export interface SettingsSectionLink {
  id: string
  label: string
}

/**
 * A settings screen: one readable column of sections, with a short list of
 * those sections beside it on wide screens. Each child block carries the
 * matching `id` so the list can jump to it.
 */
export function SettingsColumns({
  sections,
  children,
}: {
  sections: SettingsSectionLink[]
  children: ReactNode
}) {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,44rem)_11rem] xl:items-start xl:gap-16">
      <div className="max-w-[44rem] space-y-8 sm:space-y-10">{children}</div>
      {sections.length > 1 && (
        <nav
          aria-label="On this page"
          className="sticky top-[calc(var(--shell-bar)+2rem)] hidden xl:block"
        >
          <p className="mb-2 text-sm font-medium text-foreground">On this page</p>
          <ul className="border-l border-border">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px block border-l border-transparent py-1.5 pl-3 text-sm text-muted-foreground no-underline transition-colors duration-150 hover:border-input hover:text-foreground"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}

/**
 * A code the person hands to someone else, set in the code face, with a copy
 * button that says what it did. The caller owns the copy handler.
 */
export function CodeWithCopy({
  code,
  label,
  onCopy,
  copied = false,
  className,
}: {
  code: string
  /** What the code is, for the button's accessible name: "join code". */
  label: string
  onCopy: () => void
  copied?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex shrink-0 items-center gap-3', className)}>
      <span className="code whitespace-nowrap text-base font-medium text-foreground">
        {code || 'Not set'}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!code}
        onClick={onCopy}
        aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
        className="shrink-0"
      >
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  )
}
