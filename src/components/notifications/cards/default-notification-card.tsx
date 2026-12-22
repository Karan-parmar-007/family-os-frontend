import type { ReactNode } from 'react'
import { Loader2Icon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import type { NotificationItem } from '#/lib/api'
import { actionLabel } from './action-labels'
import { MoreActionsMenu, NotificationActions, NotificationRow } from './notification-row'

type RunAction = (
  notification: NotificationItem,
  action: string,
  delay?: number,
  payload?: Record<string, unknown>,
) => void

/** Actions shown as buttons before the rest fold into "More". */
const VISIBLE_SECONDARY = 2

export function DefaultNotificationCard({
  notification,
  onAction,
  pending,
  extraActions,
}: {
  notification: NotificationItem
  onAction: RunAction
  pending: boolean
  /** Rendered at the end of the action row (e.g. "Mark read"). */
  extraActions?: ReactNode
}) {
  const primary = notification.allowedActions.find((a) => a === 'ACCEPT')
  const secondary = notification.allowedActions.filter((a) => a !== 'ACCEPT')
  const shown = secondary.slice(0, VISIBLE_SECONDARY)
  const folded = secondary.slice(VISIBLE_SECONDARY)
  const actionable = notification.allowedActions.length > 0 && notification.status === 'UNREAD'

  return (
    <NotificationRow notification={notification}>
      {(actionable || extraActions) && (
        <NotificationActions>
          {actionable && primary && (
            <Button size="sm" disabled={pending} onClick={() => onAction(notification, primary)}>
              {pending && <Loader2Icon className="animate-spin" aria-hidden />}
              {actionLabel(primary)}
            </Button>
          )}
          {actionable &&
            shown.map((action) => (
              <Button
                key={action}
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => onAction(notification, action)}
              >
                {actionLabel(action)}
              </Button>
            ))}
          {actionable && (
            <MoreActionsMenu
              actions={folded}
              disabled={pending}
              onSelect={(action) => onAction(notification, action)}
            />
          )}
          {extraActions}
        </NotificationActions>
      )}
    </NotificationRow>
  )
}
