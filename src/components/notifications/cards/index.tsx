import type { ReactNode } from 'react'
import type { NotificationItem } from '#/lib/api'
import { DefaultNotificationCard } from './default-notification-card'
import { IncomeNotificationCard } from './income-notification-card'

type RunAction = (
  notification: NotificationItem,
  action: string,
  delay?: number,
  payload?: Record<string, unknown>,
) => void

export function NotificationCard({
  notification,
  onAction,
  pending,
  extraActions,
}: {
  notification: NotificationItem
  onAction: RunAction
  pending: boolean
  /** Rendered at the end of the card's action row (e.g. "Mark read"). */
  extraActions?: ReactNode
}) {
  const jobType = notification.meta?.jobType ?? notification.type

  if (jobType === 'RECURRING_INCOME' && notification.status === 'UNREAD') {
    return (
      <IncomeNotificationCard
        notification={notification}
        onAction={onAction}
        pending={pending}
        extraActions={extraActions}
      />
    )
  }

  return (
    <DefaultNotificationCard
      notification={notification}
      onAction={onAction}
      pending={pending}
      extraActions={extraActions}
    />
  )
}
