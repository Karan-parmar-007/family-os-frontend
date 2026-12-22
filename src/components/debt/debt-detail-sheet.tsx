import { useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Money } from '#/components/app/money'
import { Panel, Section } from '#/components/app/page'
import { Stat, StatRow } from '#/components/app/stat'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { useDebt, useDebtMutations, type DebtChange, type DebtPayment } from './debt-api'
import { PaymentDialog } from './payment-dialog'

function longDate(value: string) {
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function kindLabel(source: string) {
  if (source === 'OPENING') return 'Opening'
  if (source === 'EMI') return 'EMI'
  return 'Payment'
}

function historyLine(change: DebtChange, format: (value: number) => string) {
  const before = change.amountBefore != null ? format(change.amountBefore) : ''
  const after = change.amountAfter != null ? format(change.amountAfter) : ''
  if (change.kind === 'CREATED') return `Debt added with a total of ${after}`
  if (change.kind === 'AMOUNT_CHANGED') return `Total changed from ${before} to ${after}`
  if (change.kind === 'PAYMENT_ADDED') return `Payment of ${after} added${change.note === 'EMI' ? ' (EMI)' : ''}`
  if (change.kind === 'PAYMENT_EDITED') return `Payment changed from ${before} to ${after}`
  if (change.kind === 'PAYMENT_DELETED') return `Payment of ${before} deleted`
  if (change.kind === 'DETAILS_EDITED') return change.note || 'Details changed'
  return change.note || change.kind
}

export function DebtDetailSheet({
  debtId,
  onClose,
  onEdit,
}: {
  debtId: string
  onClose: () => void
  onEdit: () => void
}) {
  const detail = useDebt(debtId)
  const mutations = useDebtMutations()
  const money = useLedgerMoney()
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<DebtPayment | null>(null)
  const [deletePayment, setDeletePayment] = useState<DebtPayment | null>(null)
  const [deleteDebt, setDeleteDebt] = useState(false)
  const debt = detail.data

  async function confirmDeletePayment() {
    if (!deletePayment) return
    try {
      await mutations.removePayment.mutateAsync({ id: debtId, paymentId: deletePayment.id })
      toast.success('Payment deleted')
      setDeletePayment(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the payment')
    }
  }

  async function confirmDeleteDebt() {
    try {
      await mutations.remove.mutateAsync(debtId)
      toast.success('Debt deleted')
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the debt')
    }
  }

  return (
    <>
      <FosModalOverlay>
        <FosModalPanel
          size="lg"
          title={debt?.name ?? 'Debt'}
          description={
            debt ? (
              <>
                {debt.counterparty && <span className="block">{debt.counterparty}</span>}
                {debt.dueDate && (
                  <span className={debt.isOverdue ? 'block text-negative' : 'block'}>
                    {debt.isOverdue ? 'Overdue, was due ' : 'Due '}
                    {longDate(debt.dueDate)}
                  </span>
                )}
              </>
            ) : undefined
          }
          onClose={onClose}
        >
          {detail.isPending && <SkeletonRows rows={4} />}
          {detail.isError && (
            <ErrorState title="This debt could not be loaded" onRetry={() => void detail.refetch()}>
              {detail.error instanceof Error ? detail.error.message : 'Try again.'}
            </ErrorState>
          )}
          {debt && (
            <div className="space-y-6">
              <StatRow>
                <Stat label="Total" value={<Money value={debt.amount} />} />
                <Stat label="Paid" value={<Money value={debt.amountPaid} />} />
                <Stat label="Left" value={<Money value={debt.remainingAmount} />} />
              </StatRow>

              {debt.canEdit && (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setPaymentOpen(true)}>Record payment</Button>
                  <Button variant="outline" onClick={onEdit}>
                    Edit debt
                  </Button>
                  <Button variant="ghost" onClick={() => setDeleteDebt(true)}>
                    Delete debt
                  </Button>
                </div>
              )}

              <Section title="Payments">
                {debt.payments.length === 0 ? (
                  <EmptyState
                    title="No payments yet"
                    action={
                      debt.canEdit ? (
                        <Button variant="outline" onClick={() => setPaymentOpen(true)}>
                          Record payment
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <Panel padded={false}>
                    <div className="tbl-wrap">
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th className="num">Amount</th>
                            <th className="hidden sm:table-cell">Note</th>
                            <th className="hidden sm:table-cell">Kind</th>
                            <th className="hidden sm:table-cell">By</th>
                            <th className="num hidden sm:table-cell">Left after</th>
                            {debt.canEdit && <th><span className="sr-only">Actions</span></th>}
                          </tr>
                        </thead>
                        <tbody>
                          {debt.payments.map((payment) => (
                            <tr key={payment.id}>
                              <td>
                                <span className="block">{longDate(payment.paidAt)}</span>
                                <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">
                                  {kindLabel(payment.source)}
                                  {payment.createdByName ? `, ${payment.createdByName}` : ''}
                                  {`, ${money.format(payment.remainingAfter)} left`}
                                </span>
                              </td>
                              <td className="num">
                                <Money value={payment.amount} />
                              </td>
                              <td className="hidden sm:table-cell">{payment.note || ''}</td>
                              <td className="hidden sm:table-cell">{kindLabel(payment.source)}</td>
                              <td className="hidden sm:table-cell">{payment.createdByName || ''}</td>
                              <td className="num hidden sm:table-cell">
                                <Money value={payment.remainingAfter} />
                              </td>
                              {debt.canEdit && (
                                <td>
                                  <div className="flex justify-end gap-1">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      aria-label={`Edit payment of ${money.format(payment.amount)}`}
                                      onClick={() => setEditingPayment(payment)}
                                    >
                                      <PencilIcon aria-hidden />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      aria-label={`Delete payment of ${money.format(payment.amount)}`}
                                      onClick={() => setDeletePayment(payment)}
                                    >
                                      <Trash2Icon aria-hidden />
                                    </Button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                )}
              </Section>

              <Section title="History">
                {debt.changes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {debt.changes.map((change) => (
                      <li key={change.id}>
                        <p className="text-sm text-foreground">{historyLine(change, money.format)}</p>
                        <p className="text-xs text-muted-foreground">{change.createdByName || 'System'}</p>
                        <p className="text-xs text-muted-foreground">{longDate(change.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </div>
          )}
        </FosModalPanel>
      </FosModalOverlay>

      {paymentOpen && <PaymentDialog debtId={debtId} onClose={() => setPaymentOpen(false)} />}
      {editingPayment && (
        <PaymentDialog debtId={debtId} payment={editingPayment} onClose={() => setEditingPayment(null)} />
      )}

      {deletePayment && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Delete this payment?"
            onClose={() => setDeletePayment(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setDeletePayment(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => void confirmDeletePayment()}>
                  Delete payment
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">
              The paid amount goes down by {money.format(deletePayment.amount)}.
            </p>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {deleteDebt && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Delete this debt?"
            onClose={() => setDeleteDebt(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setDeleteDebt(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => void confirmDeleteDebt()}>
                  Delete debt
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">Payments and history for this debt are removed with it.</p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </>
  )
}
