import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Field } from '#/components/app/field'
import { ListPanel } from '#/components/app/list'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationAction,
  useNotifications,
  useUnreadNotificationCount,
} from '#/hooks/api/use-notifications'
import { PageBar } from '#/components/ui/list-pagination'
import { usePagination } from '#/lib/api/pagination'
import { ApiError, type NotificationItem } from '#/lib/api'
import { NotificationCard } from './cards'

/** "Mark all read", for the page header. Hidden once nothing is unread. */
export function MarkAllReadButton() {
  const markAll = useMarkAllNotificationsRead()
  const unread = useUnreadNotificationCount()
  if (unread.data && unread.data.count === 0) return null
  return (
    <Button
      variant="outline"
      disabled={markAll.isPending}
      onClick={() =>
        markAll.mutate(undefined, {
          onSuccess: () => toast.success('All notifications marked as read'),
          onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'Failed to mark all as read'),
        })
      }
    >
      Mark all read
    </Button>
  )
}

export function NotificationCenter({ compact = false }: { compact?: boolean }) {
  const paging = usePagination()
  const { data, isLoading, isError, refetch } = useNotifications(
    compact ? 1 : paging.page,
    compact ? 5 : paging.pageSize,
  )
  const act = useNotificationAction()
  const markRead = useMarkNotificationRead()
  const [delayTarget, setDelayTarget] = useState<NotificationItem | null>(null)
  const [delayDays, setDelayDays] = useState('7')

  const runAction = (
    notification: NotificationItem,
    action: string,
    delay?: number,
    payload?: Record<string, unknown>,
  ) => {
    act.mutate(
      {
        notificationId: notification.id,
        body: { action, delayDays: delay, payload },
      },
      {
        onSuccess: () => toast.success('Action applied'),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : 'Action failed'),
      },
    )
  }

  const handleAction = (
    notification: NotificationItem,
    action: string,
    delay?: number,
    payload?: Record<string, unknown>,
  ) => {
    if (action === 'DECLINE_DELAY') {
      setDelayTarget(notification)
      setDelayDays('7')
      return
    }
    runAction(notification, action, delay, payload)
  }

  const submitDelay = (e: React.FormEvent) => {
    e.preventDefault()
    if (!delayTarget) return
    const days = parseInt(delayDays, 10)
    if (isNaN(days) || days < 1 || days > 90) {
      toast.error('Enter delay between 1 and 90 days')
      return
    }
    runAction(delayTarget, 'DECLINE_DELAY', days)
    setDelayTarget(null)
  }

  if (isError) {
    return (
      <ErrorState title="Notifications could not be loaded" onRetry={() => void refetch()}>
        They may not be turned on for this server. Check your connection and try again.
      </ErrorState>
    )
  }

  if (isLoading) {
    return <SkeletonRows rows={compact ? 3 : 5} />
  }

  const items = data?.items ?? []

  if (items.length === 0) {
    return (
      <EmptyState
        title="You're all caught up"
        action={
          <Button variant="outline" asChild>
            <Link to="/personal/upcoming">See what is coming up</Link>
          </Button>
        }
      >
        When scheduled income, an EMI or another planned payment falls due, it appears here for you
        to confirm, adjust or skip.
      </EmptyState>
    )
  }

  return (
    <>
      <ListPanel>
        {items.map((n) => (
          <li key={n.id}>
            <NotificationCard
              notification={n}
              onAction={handleAction}
              pending={act.isPending}
              extraActions={
                n.status === 'UNREAD' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={markRead.isPending}
                    onClick={() =>
                      markRead.mutate(n.id, {
                        onSuccess: () => toast.success('Marked as read'),
                      })
                    }
                  >
                    Mark read
                  </Button>
                ) : undefined
              }
            />
          </li>
        ))}
      </ListPanel>
      {!compact && <PageBar state={paging} data={data} />}

      {delayTarget && (
        <Dialog open onOpenChange={(open) => !open && setDelayTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remind me later</DialogTitle>
              <DialogDescription>
                How many days should we wait before asking again?
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submitDelay} className="space-y-5">
              <Field label="Days to wait" help="Between 1 and 90 days.">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    name="delay-days"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={90}
                    value={delayDays}
                    onChange={(e) => setDelayDays(e.target.value)}
                    className="fig sm:max-w-40"
                    required
                  />
                )}
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDelayTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={act.isPending}>
                  Remind me later
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
