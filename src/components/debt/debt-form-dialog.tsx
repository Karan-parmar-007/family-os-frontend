import { useId, useState } from 'react'
import { CheckIcon } from 'lucide-react'
import { toast } from 'sonner'
import { AmountHint } from '#/components/app/amount-hint'
import { Field } from '#/components/app/field'
import { CategoryPicker } from '#/components/common/category-picker'
import { DocumentUploader } from '#/components/common/document-uploader'
import { FrequencySelector, type Schedule } from '#/components/common/frequency-selector'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { useFamilyMembers } from '#/hooks/api/use-families'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { cn } from '#/lib/utils'
import { useDebtMutations, type Debt, type DebtScope } from './debt-api'

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const labelId = useId()
  return (
    <div className="min-w-0">
      <p id={labelId} className="mb-1.5 text-sm font-medium text-foreground">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const on = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option.value)}
              className={cn(
                'flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-[6px] border px-3 text-sm transition-colors duration-150 pointer-coarse:h-11',
                on
                  ? 'border-foreground bg-secondary font-medium text-foreground'
                  : 'border-input bg-cotton text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {on && <CheckIcon className="size-4 shrink-0" aria-hidden />}
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CheckRow({
  checked,
  onChange,
  title,
  help,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  title: string
  help?: string
}) {
  const id = useId()
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-[1.125rem] shrink-0 accent-primary"
      />
      <span className="min-w-0 text-sm">
        <span className="block font-medium text-foreground">{title}</span>
        {help && <span className="mt-0.5 block text-xs text-muted-foreground">{help}</span>}
      </span>
    </label>
  )
}

export function DebtFormDialog({
  mode,
  scope,
  familyId,
  onClose,
}: {
  mode: { type: 'create' } | { type: 'edit'; debt: Debt }
  scope: DebtScope
  familyId?: string
  onClose: () => void
}) {
  const isPersonal = scope === 'PERSONAL'
  const editing = mode.type === 'edit' ? mode.debt : null
  const money = useLedgerMoney()
  const formId = useId()
  const mutations = useDebtMutations()
  const { data: membersData } = useFamilyMembers(familyId || '')
  const members = membersData?.items ?? []

  const [name, setName] = useState(editing?.name ?? '')
  const [counterparty, setCounterparty] = useState(editing?.counterparty ?? '')
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [amountPaid, setAmountPaid] = useState('0')
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? '')
  const [startedOn, setStartedOn] = useState(editing?.startedOn ?? '')
  const [interestRate, setInterestRate] = useState(editing?.interestRate != null ? String(editing.interestRate) : '')
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(editing?.categoryId ?? null)
  const [documentId, setDocumentId] = useState<string | null>(editing?.documentId ?? null)
  const [ownerType, setOwnerType] = useState<'FAMILY' | 'MEMBER'>(editing?.ownerType === 'MEMBER' ? 'MEMBER' : 'FAMILY')
  const [ownerUserId, setOwnerUserId] = useState(editing?.ownerUserId ?? '')
  const [letEveryoneEdit, setLetEveryoneEdit] = useState(editing?.letEveryoneEdit ?? true)
  const [hasEmi, setHasEmi] = useState(false)
  const [emiAmount, setEmiAmount] = useState('')
  const [schedule, setSchedule] = useState<Schedule>({ frequency: 'MONTHLY', everyN: 1 })
  const [nextEmiDate, setNextEmiDate] = useState('')
  const [addEmiToPaid, setAddEmiToPaid] = useState(true)
  const [amountError, setAmountError] = useState<string | null>(null)

  const pending = mutations.create.isPending || mutations.update.isPending

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = parseFloat(amount)
    if (!name.trim() || Number.isNaN(parsed) || parsed <= 0) {
      toast.error('Enter a name and a total amount')
      return
    }
    setAmountError(null)
    try {
      if (editing) {
        await mutations.update.mutateAsync({
          id: editing.id,
          body: {
            name: name.trim(),
            amount: parsed,
            counterparty: counterparty.trim() || null,
            dueDate: dueDate || null,
            startedOn: startedOn || null,
            interestRate: interestRate ? parseFloat(interestRate) : null,
            notes: notes.trim() || null,
            categoryId,
            documentId,
            letEveryoneEdit,
          },
        })
        toast.success('Debt updated')
      } else {
        const paid = parseFloat(amountPaid || '0')
        await mutations.create.mutateAsync({
          scope,
          familyId: isPersonal ? null : familyId,
          ownerType: isPersonal ? 'SELF' : ownerType,
          ownerUserId: !isPersonal && ownerType === 'MEMBER' ? ownerUserId : null,
          name: name.trim(),
          counterparty: counterparty.trim() || null,
          amount: parsed,
          amountPaid: Number.isNaN(paid) ? 0 : paid,
          dueDate: dueDate || null,
          startedOn: startedOn || null,
          interestRate: interestRate ? parseFloat(interestRate) : null,
          notes: notes.trim() || null,
          categoryId,
          documentId,
          letEveryoneEdit,
          hasEmi,
          emiAmount: hasEmi && emiAmount ? parseFloat(emiAmount) : null,
          frequency: hasEmi ? schedule.frequency : null,
          everyN: hasEmi ? schedule.everyN : 1,
          nextEmiDate: hasEmi && nextEmiDate ? new Date(nextEmiDate).toISOString() : null,
          addEmiToPaid,
        })
        toast.success('Debt added')
      }
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save the debt'
      if (message.toLowerCase().includes('already paid') || message.toLowerCase().includes('less than')) {
        setAmountError('Less than what is already paid')
      }
      toast.error(message)
    }
  }

  return (
    <FosModalOverlay>
      <FosModalPanel
        title={editing ? 'Edit debt' : 'Add debt'}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={pending}>
              {editing ? 'Save changes' : 'Save debt'}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={(event) => void submit(event)} className="space-y-4">
          <Field label="Name">
            {({ id }) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} required />}
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Lender" optional>
              {({ id }) => (
                <Input id={id} value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
              )}
            </Field>
            <Field label="Due date" optional>
              {({ id }) => <Input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Total amount"
              error={amountError ?? undefined}
              help={
                <>
                  {editing ? `At least ${money.formatLedger(editing.amountPaid)} is already paid. ` : null}
                  <AmountHint value={amount} />
                </>
              }
            >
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
            {!editing && (
              <Field label="Already paid" help={<AmountHint value={amountPaid} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="fig"
                  />
                )}
              </Field>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Start date" optional>
              {({ id }) => (
                <Input id={id} type="date" value={startedOn} onChange={(e) => setStartedOn(e.target.value)} />
              )}
            </Field>
            <Field label="Interest rate" optional>
              {({ id }) => (
                <Input
                  id={id}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                />
              )}
            </Field>
          </div>
          <Field label="Notes" optional>
            {({ id }) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}
          </Field>
          <CategoryPicker
            scope={scope}
            categoryType="DEBT"
            familyId={isPersonal ? undefined : familyId}
            value={categoryId}
            onSelect={(cat) => setCategoryId(cat?.id ?? null)}
          />
          <DocumentUploader
            documentId={documentId}
            onDocumentChange={(id) => setDocumentId(id)}
            familyId={familyId}
            isPersonal={isPersonal}
            label="Loan agreement or sanction letter"
          />
          {!isPersonal && !editing && (
            <div className="space-y-3 border-t border-border pt-4">
              <Choice
                label="Whose debt this is"
                value={ownerType}
                options={[
                  { value: 'FAMILY', label: 'The household' },
                  { value: 'MEMBER', label: 'One member' },
                ]}
                onChange={setOwnerType}
              />
              {ownerType === 'MEMBER' && (
                <Field label="Member">
                  {({ id }) => (
                    <NativeSelect id={id} value={ownerUserId} onChange={(e) => setOwnerUserId(e.target.value)} required>
                      <option value="">Select family member</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
              )}
            </div>
          )}
          {!editing && (
            <div className="border-t border-border pt-2.5">
              <CheckRow
                checked={hasEmi}
                onChange={setHasEmi}
                title="Pay by recurring EMI"
                help="Each instalment is taken from savings on schedule as a recurring expense."
              />
              {hasEmi && (
                <div className="mt-2 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="EMI amount" help={<AmountHint value={emiAmount} />}>
                      {({ id }) => (
                        <Input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          value={emiAmount}
                          onChange={(e) => setEmiAmount(e.target.value)}
                          required
                        />
                      )}
                    </Field>
                    <Field label="Next EMI date">
                      {({ id }) => (
                        <Input id={id} type="date" value={nextEmiDate} onChange={(e) => setNextEmiDate(e.target.value)} required />
                      )}
                    </Field>
                  </div>
                  <FrequencySelector value={schedule} onChange={setSchedule} label="EMI repeats" />
                  <CheckRow
                    checked={addEmiToPaid}
                    onChange={setAddEmiToPaid}
                    title="Count each EMI towards the amount paid"
                    help="The paid amount goes up once each time the EMI applies."
                  />
                </div>
              )}
            </div>
          )}
          {!isPersonal && (
            <CheckRow
              checked={letEveryoneEdit}
              onChange={setLetEveryoneEdit}
              title="Let all household members edit this debt"
            />
          )}
        </form>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
