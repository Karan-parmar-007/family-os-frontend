import { useId, useState } from 'react'
import { toast } from 'sonner'
import { AmountHint } from '#/components/app/amount-hint'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { inputToIso, isoToInput, todayInput } from '#/lib/dates'
import { useDebtMutations, type DebtPayment } from './debt-api'

export function PaymentDialog({
  debtId,
  payment,
  onClose,
}: {
  debtId: string
  payment?: DebtPayment
  onClose: () => void
}) {
  const formId = useId()
  const checkId = useId()
  const mutations = useDebtMutations()
  const [amount, setAmount] = useState(payment ? String(payment.amount) : '')
  const [date, setDate] = useState(payment ? isoToInput(payment.paidAt) : todayInput())
  const [note, setNote] = useState(payment?.note ?? '')
  const [affectsBalance, setAffectsBalance] = useState(true)
  const [amountError, setAmountError] = useState<string | null>(null)
  const pending = mutations.addPayment.isPending || mutations.updatePayment.isPending

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = parseFloat(amount)
    if (Number.isNaN(parsed) || parsed <= 0) {
      setAmountError('Enter the amount of this payment')
      return
    }
    setAmountError(null)
    try {
      if (payment) {
        await mutations.updatePayment.mutateAsync({
          id: debtId,
          paymentId: payment.id,
          body: { amount: parsed, paidAt: inputToIso(date), note: note.trim() || null },
        })
        toast.success('Payment updated')
      } else {
        await mutations.addPayment.mutateAsync({
          id: debtId,
          body: {
            amount: parsed,
            paidAt: inputToIso(date),
            note: note.trim() || null,
            affectsBalance,
          },
        })
        toast.success(affectsBalance ? 'Payment recorded and savings updated' : 'Payment recorded')
      }
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save the payment'
      if (message.toLowerCase().includes('more than')) setAmountError(message)
      toast.error(message)
    }
  }

  return (
    <FosModalOverlay>
      <FosModalPanel
        size="sm"
        title={payment ? 'Edit payment' : 'Record payment'}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={pending}>
              Save payment
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={(event) => void submit(event)} className="space-y-4">
          <Field label="Amount" error={amountError ?? undefined} help={<AmountHint value={amount} />}>
            {({ id }) => (
              <Input
                id={id}
                type="number"
                inputMode="decimal"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="fig"
                required
              />
            )}
          </Field>
          <Field label="Date">
            {({ id }) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />}
          </Field>
          <Field label="Note" optional>
            {({ id }) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          {!payment && (
            <label htmlFor={checkId} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
              <input
                id={checkId}
                type="checkbox"
                checked={affectsBalance}
                onChange={(e) => setAffectsBalance(e.target.checked)}
                className="mt-0.5 size-[1.125rem] shrink-0 accent-primary"
              />
              <span className="text-sm">
                <span className="block font-medium text-foreground">Take it from savings</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Takes the money out of savings.</span>
              </span>
            </label>
          )}
          {payment?.movedSavings && (
            <p className="text-sm text-muted-foreground">
              This payment came out of savings. Changing the amount changes savings by the difference.
            </p>
          )}
        </form>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
