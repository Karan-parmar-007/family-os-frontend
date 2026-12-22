import { useState } from 'react'
import type { ReactNode } from 'react'
import { Loader2Icon } from 'lucide-react'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import type { NotificationItem } from '#/lib/api'
import { ACTION_LABELS } from './action-labels'
import { MoreActionsMenu, NotificationActions, NotificationRow } from './notification-row'

type RunAction = (
  notification: NotificationItem,
  action: string,
  delay?: number,
  payload?: Record<string, unknown>,
) => void

export function IncomeNotificationCard({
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
  const [amount, setAmount] = useState(notification.meta?.amount ?? '')
  const splits = notification.meta?.incomeSplits ?? []
  const [allocations, setAllocations] = useState(
    splits.map((s) => ({ familyId: s.familyId, amount: s.amount })),
  )
  const [personal, setPersonal] = useState(notification.meta?.personalAmount ?? '0')
  const [adjusting, setAdjusting] = useState(false)

  const submitAdjust = () => {
    onAction(notification, 'ADJUST_AMOUNT', undefined, {
      newAmount: amount,
      incomeAllocations: allocations,
      personalAmount: personal,
    })
  }

  const others = notification.allowedActions.filter((a) => !['ACCEPT', 'ADJUST_AMOUNT'].includes(a))
  const unread = notification.status === 'UNREAD'

  return (
    <NotificationRow notification={notification}>
      {unread && adjusting && (
        <div className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
          <Field label="Amount received">
            {({ id, describedBy }) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                inputMode="decimal"
                className="fig"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            )}
          </Field>
          {allocations.map((row, idx) => (
            <Field key={row.familyId} label={`${splits[idx]?.familyName ?? 'Family'} share`}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  inputMode="decimal"
                  className="fig"
                  value={row.amount}
                  onChange={(e) => {
                    const next = [...allocations]
                    next[idx] = { ...row, amount: e.target.value }
                    setAllocations(next)
                  }}
                />
              )}
            </Field>
          ))}
          <Field label="Personal share">
            {({ id, describedBy }) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                inputMode="decimal"
                className="fig"
                value={personal}
                onChange={(e) => setPersonal(e.target.value)}
              />
            )}
          </Field>
        </div>
      )}

      {(unread || extraActions) && (
        <NotificationActions>
          {unread && adjusting && (
            <>
              <Button size="sm" disabled={pending} onClick={submitAdjust}>
                {pending && <Loader2Icon className="animate-spin" aria-hidden />}
                Save this amount
              </Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => setAdjusting(false)}>
                Cancel
              </Button>
            </>
          )}
          {unread && !adjusting && (
            <>
              <Button size="sm" disabled={pending} onClick={() => onAction(notification, 'ACCEPT')}>
                {pending && <Loader2Icon className="animate-spin" aria-hidden />}
                {ACTION_LABELS.ACCEPT.label}
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => setAdjusting(true)}>
                {ACTION_LABELS.ADJUST_AMOUNT.label}
              </Button>
              <MoreActionsMenu
                actions={others}
                disabled={pending}
                onSelect={(action) => onAction(notification, action)}
              />
            </>
          )}
          {extraActions}
        </NotificationActions>
      )}
    </NotificationRow>
  )
}
