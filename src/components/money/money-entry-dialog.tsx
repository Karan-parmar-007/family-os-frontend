import { useId, useState } from 'react'
import { CheckIcon } from 'lucide-react'
import { toast } from 'sonner'
import { AmountHint } from '#/components/app/amount-hint'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { CategoryPicker } from '#/components/common/category-picker'
import { DocumentUploader } from '#/components/common/document-uploader'
import { FrequencySelector, toSchedule, type Schedule } from '#/components/common/frequency-selector'
import { LetEveryoneEditSection } from '#/components/forms/let-everyone-edit-section'
import {
  useMoneyMutations,
  type MoneyEvent,
  type MoneyKind,
  type MoneyParty,
  type MoneyRule,
  type MoneyScope,
} from '#/hooks/api/use-money'
import { inputToEndOfDayIso, inputToIso, isoToInput, todayInput } from '#/lib/dates'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { cn } from '#/lib/utils'

export type EntryDialogMode =
  /** `recurring` opens the dialog on the recurring tab. */
  | { type: 'create'; recurring?: boolean }
  | { type: 'rule'; rule: MoneyRule }
  | { type: 'event'; event: MoneyEvent }

type EndMode = 'never' | 'date' | 'count'

interface Member {
  id: string
  name?: string | null
  email?: string | null
}

const END_OPTIONS = [
  ['never', 'Never'],
  ['date', 'On a date'],
  ['count', 'After N times'],
] as const

const ENTRY_OPTIONS = [
  ['event', 'One-time'],
  ['recurring', 'Recurring'],
] as const

/** The ledger currency's symbol, to sit in front of the amount field. */
function currencySymbol(code: string | undefined) {
  if (!code) return ''
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0)
    return parts.find((part) => part.type === 'currency')?.value ?? ''
  } catch {
    return ''
  }
}

/** Two or three choices where one is always on. The chosen one is the raised sheet. */
function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  labelledBy,
}: {
  label?: string
  labelledBy?: string
  value: T
  onChange: (value: T) => void
  options: readonly (readonly [T, string])[]
}) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-[8px] bg-paper-3 p-1"
    >
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            'min-h-9 min-w-0 truncate rounded-[6px] px-2 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11',
            value === option
              ? 'bg-card text-foreground shadow-card'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

function partyKeys(parties: MoneyParty[] | undefined): string[] {
  const keys = (parties ?? []).map((p) => (p.partyType === 'FAMILY' ? 'FAMILY' : p.userId || ''))
  return keys.filter(Boolean).length ? keys.filter(Boolean) : ['FAMILY']
}

export function MoneyEntryDialog({
  mode,
  kind,
  scope,
  familyId,
  members,
  onClose,
}: {
  mode: EntryDialogMode
  kind: MoneyKind
  scope: MoneyScope
  familyId?: string
  members: Member[]
  onClose: () => void
}) {
  const money = useLedgerMoney()
  const isIncome = kind === 'INCOME'
  const rule = mode.type === 'rule' ? mode.rule : null
  const event = mode.type === 'event' ? mode.event : null
  const source = rule ?? event

  const [entryType, setEntryType] = useState<'event' | 'recurring'>(
    rule || (mode.type === 'create' && mode.recurring) ? 'recurring' : 'event',
  )
  const [name, setName] = useState(source?.name ?? '')
  const [amount, setAmount] = useState(source ? String(source.amount) : '')
  const [categoryId, setCategoryId] = useState<string | null>(source?.categoryId ?? null)
  const [documentId, setDocumentId] = useState<string | null>(source?.documentId ?? null)
  const [documentName, setDocumentName] = useState<string | null>(null)
  const [letEveryoneEdit, setLetEveryoneEdit] = useState(source?.letEveryoneEdit ?? true)
  const [parties, setParties] = useState<string[]>(partyKeys(source?.parties))
  const [occurredAt, setOccurredAt] = useState(event ? isoToInput(event.occurredAt) : todayInput())
  const [schedule, setSchedule] = useState<Schedule>(toSchedule(rule?.frequency, rule?.everyN))
  const [nextRunAt, setNextRunAt] = useState(rule ? isoToInput(rule.nextRunAt) : todayInput())
  const [endMode, setEndMode] = useState<EndMode>(rule?.endAt ? 'date' : rule?.maxRuns ? 'count' : 'never')
  const [endAt, setEndAt] = useState(rule?.endAt ? isoToInput(rule.endAt) : '')
  const [maxRuns, setMaxRuns] = useState(rule?.maxRuns ? String(rule.maxRuns) : '12')

  const { createRule, updateRule, createEvent, updateEvent } = useMoneyMutations()
  const saving = createRule.isPending || updateRule.isPending || createEvent.isPending || updateEvent.isPending
  const isRecurring = entryType === 'recurring'

  const toggleParty = (key: string) =>
    setParties((prev) =>
      prev.includes(key) ? (prev.length === 1 ? prev : prev.filter((p) => p !== key)) : [...prev, key],
    )

  const partiesPayload = parties.map((p) =>
    p === 'FAMILY' ? { partyType: 'FAMILY' } : { partyType: 'MEMBER', userId: p },
  )

  const endPayload = () => ({
    endAt: endMode === 'date' && endAt ? inputToEndOfDayIso(endAt) : null,
    maxRuns: endMode === 'count' ? Math.max(1, parseInt(maxRuns, 10) || 1) : null,
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(amount)
    if (!name.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      toast.error('Enter a name and an amount above zero')
      return
    }
    if (isRecurring && endMode === 'date' && endAt && endAt < nextRunAt) {
      toast.error('The end date must be on or after the first date')
      return
    }
    const common = {
      name: name.trim(),
      amount: parsed,
      categoryId,
      documentId,
      ...(scope === 'FAMILY' ? { letEveryoneEdit } : {}),
    }
    try {
      if (rule) {
        await updateRule.mutateAsync({
          id: rule.id,
          body: {
            ...common,
            frequency: schedule.frequency,
            everyN: schedule.everyN,
            ...(nextRunAt !== isoToInput(rule.nextRunAt) ? { nextRunAt: inputToIso(nextRunAt) } : {}),
            ...endPayload(),
            ...(scope === 'FAMILY' ? { parties: partiesPayload } : {}),
          },
        })
        toast.success('Recurring entry updated')
      } else if (event) {
        await updateEvent.mutateAsync({
          id: event.id,
          body: {
            ...common,
            ...(occurredAt !== isoToInput(event.occurredAt) ? { occurredAt: inputToIso(occurredAt) } : {}),
          },
        })
        toast.success('Entry updated')
      } else if (isRecurring) {
        await createRule.mutateAsync({
          ...common,
          scope,
          familyId: scope === 'FAMILY' ? familyId : null,
          kind,
          frequency: schedule.frequency,
          everyN: schedule.everyN,
          nextRunAt: inputToIso(nextRunAt),
          ...endPayload(),
          parties: scope === 'FAMILY' ? partiesPayload : [],
        })
        toast.success(`Recurring ${isIncome ? 'income' : 'expense'} added`)
      } else {
        await createEvent.mutateAsync({
          ...common,
          scope,
          familyId: scope === 'FAMILY' ? familyId : null,
          kind,
          occurredAt: inputToIso(occurredAt),
          parties: scope === 'FAMILY' ? partiesPayload : [],
        })
        toast.success(`${isIncome ? 'Income' : 'Expense'} recorded`)
      }
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save')
    }
  }

  const title = rule
    ? 'Edit recurring entry'
    : event
      ? 'Edit entry'
      : `Add ${isIncome ? 'income' : 'expense'}`

  const formId = useId()
  const partyLabelId = `${formId}-party`
  const endsLabelId = `${formId}-ends`
  const symbol = currencySymbol(money.ledger)
  const partyOptions = [
    { id: 'FAMILY', label: 'Entire household' },
    ...members.map((m) => ({ id: m.id, label: m.name || m.email || 'Member' })),
  ]

  return (
    <FosModalOverlay>
      <FosModalPanel
        title={title}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={saving}>
              {saving ? 'Saving…' : mode.type === 'create' ? `Add ${isIncome ? 'income' : 'expense'}` : 'Save changes'}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="space-y-4">
          {mode.type === 'create' && (
            <Segmented label="How often" value={entryType} onChange={setEntryType} options={ENTRY_OPTIONS} />
          )}

          <Field label={isRecurring ? 'Amount each time' : 'Amount'} help={<AmountHint value={amount} />}>
            {({ id }) => (
              // The amount leads: large, numeric keypad on a phone, focused on open when adding.
              <div className="flex h-14 items-center gap-2 rounded-[6px] border border-input bg-cotton px-3 transition-[background-color] duration-150 focus-within:outline-2 focus-within:outline-offset-[-3px] focus-within:outline-focus hover:bg-secondary">
                {symbol && (
                  <span aria-hidden className="fig shrink-0 text-xl text-muted-foreground">
                    {symbol}
                  </span>
                )}
                <input
                  id={id}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus={mode.type === 'create'}
                  className="fig h-full w-full min-w-0 appearance-none bg-transparent text-2xl! font-semibold [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
                  required
                />
              </div>
            )}
          </Field>

          <Field label="Name">
            {({ id }) => (
              <Input
                id={id}
                placeholder={isIncome ? 'Salary, dividends' : 'Rent, groceries'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={255}
                required
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <CategoryPicker
              scope={scope}
              categoryType={kind}
              familyId={familyId}
              value={categoryId}
              onSelect={(cat) => setCategoryId(cat?.id ?? null)}
              label="Category"
            />
            {isRecurring ? (
              <Field label={rule ? 'Next date' : 'First date'}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="date"
                    value={nextRunAt}
                    onChange={(e) => setNextRunAt(e.target.value)}
                    required
                  />
                )}
              </Field>
            ) : (
              <Field label="Date">
                {({ id }) => (
                  <Input
                    id={id}
                    type="date"
                    value={occurredAt}
                    onChange={(e) => setOccurredAt(e.target.value)}
                    required
                  />
                )}
              </Field>
            )}
          </div>

          {isRecurring && (
            <>
              <FrequencySelector value={schedule} onChange={setSchedule} />
              <div className="min-w-0">
                <p id={endsLabelId} className="mb-1.5 text-sm font-medium text-foreground">
                  Ends
                </p>
                <Segmented labelledBy={endsLabelId} value={endMode} onChange={setEndMode} options={END_OPTIONS} />
                {endMode === 'date' && (
                  <Input
                    type="date"
                    aria-label="End date"
                    value={endAt}
                    min={nextRunAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="mt-2"
                    required
                  />
                )}
                {endMode === 'count' && (
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      aria-label="Number of times"
                      min={1}
                      max={10000}
                      value={maxRuns}
                      onChange={(e) => setMaxRuns(e.target.value)}
                      className="fig w-24 shrink-0"
                    />
                    <span className="min-w-0 text-sm text-muted-foreground">
                      times in total{rule ? ` (${rule.runCount} already posted)` : ''}
                    </span>
                  </div>
                )}
              </div>
            </>
          )}

          {scope === 'FAMILY' && mode.type !== 'event' && (
            <div className="min-w-0">
              <p id={partyLabelId} className="mb-1.5 text-sm font-medium text-foreground">
                {isIncome ? 'Earned by' : 'Used by'}
              </p>
              <div role="group" aria-labelledby={partyLabelId} className="flex flex-wrap gap-2">
                {partyOptions.map((opt) => {
                  const on = parties.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleParty(opt.id)}
                      className={cn(
                        'inline-flex min-h-9 min-w-0 max-w-full items-center gap-1.5 rounded-[6px] border px-3 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11',
                        on
                          ? 'border-primary bg-paper-3 text-foreground'
                          : 'border-input bg-cotton text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )}
                    >
                      {on && <CheckIcon className="size-3.5 shrink-0" aria-hidden />}
                      <span className="truncate">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <DocumentUploader
            documentId={documentId}
            documentName={documentName}
            onDocumentChange={(id, docName) => {
              setDocumentId(id)
              setDocumentName(docName ?? null)
            }}
            familyId={familyId}
            isPersonal={scope === 'PERSONAL'}
            label={isIncome ? 'Payslip or proof' : 'Receipt or invoice'}
            hint="Optional. PDF or image, up to 25 MB."
          />

          {scope === 'FAMILY' && (
            <LetEveryoneEditSection
              allowed
              checked={letEveryoneEdit}
              onCheckedChange={setLetEveryoneEdit}
              allowedDescription="On: any family member can change or delete it. Off: only you and the family head."
            />
          )}

          <p className="border-t border-border pt-3 text-xs text-muted-foreground">
            {isRecurring
              ? 'Posts automatically at 18:00 on each due date. Missed dates are caught up.'
              : 'Posts to the balance right away.'}
            {!isIncome &&
              ` If the balance is too low it still posts, and an email goes to ${
                scope === 'FAMILY' ? 'the family head' : 'you'
              }.`}
          </p>
        </form>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
