import type { ReactNode } from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import type { NotificationItem } from '#/lib/api'
import { cn } from '#/lib/utils'
import { ACTION_LABELS, actionLabel } from './action-labels'

const DAY_MS = 86_400_000

/** "Just now", "3 hours ago", "Yesterday", "4 days ago", then the date. */
function plainTime(iso: string) {
  const then = new Date(iso)
  const minutes = Math.round((Date.now() - then.getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((today.getTime() - new Date(then).setHours(0, 0, 0, 0)) / DAY_MS)
  if (days <= 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return then.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: then.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

function exactTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const STATUS_WORDS: Record<string, string> = {
  UNREAD: 'Unread',
  READ: 'Read',
  ACTIONED: 'Answered',
  DISMISSED: 'Dismissed',
}

/**
 * One notification in the list: title and time, a line of detail, its state in
 * words, then whatever actions the card passes as children. Unread rows carry a
 * coral rule on the left, a heavier title and the word "Unread".
 */
export function NotificationRow({
  notification,
  children,
}: {
  notification: NotificationItem
  children?: ReactNode
}) {
  const unread = notification.status === 'UNREAD'
  const entityName = notification.meta?.entityName
  return (
    <div
      className={cn(
        'min-w-0 border-l-2 px-4 py-3.5 text-sm sm:px-5',
        unread ? 'border-l-brand' : 'border-l-transparent',
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className={cn('min-w-0', unread ? 'font-semibold' : 'font-medium')}>
          {notification.title}
        </p>
        <time
          dateTime={notification.createdAt}
          title={exactTime(notification.createdAt)}
          className="shrink-0 whitespace-nowrap text-xs text-muted-foreground"
        >
          {plainTime(notification.createdAt)}
        </time>
      </div>
      {entityName && <p className="mt-0.5 text-xs text-muted-foreground">{entityName}</p>}
      {notification.body && <p className="mt-1 text-muted-foreground">{notification.body}</p>}
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        <span className={cn(unread && 'font-medium text-brand')}>
          {STATUS_WORDS[notification.status] ?? actionLabel(notification.status)}
        </span>
        {notification.actionTaken && (
          <span>Action taken: {actionLabel(notification.actionTaken)}</span>
        )}
      </p>
      {children}
    </div>
  )
}

/** The row of buttons under an actionable notification. */
export function NotificationActions({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div>
}

/** The actions that do not fit as buttons, each with its one-line explanation. */
export function MoreActionsMenu({
  actions,
  disabled,
  onSelect,
}: {
  actions: string[]
  disabled?: boolean
  onSelect: (action: string) => void
}) {
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>
          More
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 max-w-[calc(100vw-2rem)]">
        {actions.map((action) => (
          <DropdownMenuItem
            key={action}
            onSelect={() => onSelect(action)}
            className="flex-col items-start gap-0"
          >
            <span>{actionLabel(action)}</span>
            {ACTION_LABELS[action]?.sub && (
              <span className="text-xs text-muted-foreground">{ACTION_LABELS[action].sub}</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
