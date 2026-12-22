import type { ReactNode } from 'react'
import { MoreHorizontalIcon, SearchIcon } from 'lucide-react'
import { ErrorState } from '#/components/app/states'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Input } from '#/components/ui/input'
import { ApiError } from '#/lib/api/client'

/** A list under /admin failed. A refused token reads as "admins only", not as a fault. */
export function AdminLoadError({
  what,
  error,
  onRetry,
}: {
  what: string
  error: unknown
  onRetry?: () => void
}) {
  const status = error instanceof ApiError ? error.status : null
  if (status === 401 || status === 403) {
    return (
      <ErrorState title={`Only platform admins can see ${what.toLowerCase()}`}>
        Your account cannot open this list. Ask the platform owner if you need access.
      </ErrorState>
    )
  }
  return (
    <ErrorState title={`${what} could not be loaded`} onRetry={onRetry}>
      {error instanceof Error && error.message ? error.message : undefined}
    </ErrorState>
  )
}

/** Search box above an admin table. */
export function AdminSearch({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        className="pl-9"
      />
    </div>
  )
}

export interface RowAction {
  label: string
  onSelect: () => void
  destructive?: boolean
}

/** The actions for one table row, behind a single "more" button. */
export function RowMenu({ label, actions }: { label: string; actions: RowAction[] }) {
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label}>
          <MoreHorizontalIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant={action.destructive ? 'destructive' : 'default'}
            onSelect={action.onSelect}
          >
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Ask before something that cannot be undone. The red button lives only here. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  pending,
  onConfirm,
  onClose,
}: {
  title: ReactNode
  children: ReactNode
  confirmLabel: string
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <FosModalOverlay>
      <FosModalPanel
        size="sm"
        title={title}
        onClose={onClose}
        footer={
          <>
            <Button variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending ? 'Deleting…' : confirmLabel}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">{children}</p>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
