import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { AppShell } from "#/components/layout/app-shell"
import { AmountHint } from "#/components/app/amount-hint"
import { Field } from "#/components/app/field"
import { ListPanel, ListRow } from "#/components/app/list"
import { Money } from "#/components/app/money"
import { PageHeader } from "#/components/app/page"
import { Stat, StatRow } from "#/components/app/stat"
import { EmptyState, ErrorState, SkeletonRows, SkeletonStats } from "#/components/app/states"
import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import { FosModalOverlay, FosModalPanel } from "#/components/ui/fos-modal"
import { Input } from "#/components/ui/input"
import { NativeSelect } from "#/components/ui/native-select"
import { CategoryManageButton } from "#/components/common/category-manager"
import { CategoryPicker } from "#/components/common/category-picker"
import { DocumentUploader } from "#/components/common/document-uploader"
import { LetEveryoneEditSection } from "#/components/forms/let-everyone-edit-section"
import { PageBar } from "#/components/ui/list-pagination"
import { usePagination } from "#/lib/api/pagination"
import { useCreateInsurance, useDeleteInsurance, useInsurance, useUpdateInsurance } from "#/hooks/api/use-insurance"
import { useScope } from "#/hooks/use-scope"
import { useCurrencies } from "#/hooks/api/use-currencies"
import { useLedgerMoney } from "#/hooks/use-ledger-money"
import { ApiError, documentsApi } from "#/lib/api"
import type { InsuranceSummary } from "#/lib/api/types"
import { crossRate } from "#/lib/currency-math"
import { formatCurrency } from "#/lib/format"
import { toast } from "sonner"
import { MoreVerticalIcon, PaperclipIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface Search {
  scope?: string
}

/** The list also returns the policy term; the shared type does not name those fields yet. */
type PolicyRow = InsuranceSummary & {
  startDate?: string | null
  endDate?: string | null
}

const EVERY_LABEL: Record<string, string> = {
  MONTHLY: "monthly",
  QUARTERLY: "quarterly",
  HALF_YEARLY: "half-yearly",
  YEARLY: "yearly",
}

const DAY_MS = 86_400_000
/** Policies ending within this many days are flagged. */
const RENEWAL_WINDOW_DAYS = 60

export const Route = createFileRoute("/_authenticated/insurance/$familyId")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    scope: typeof search.scope === "string" ? search.scope : undefined,
  }),
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: InsurancePage,
})

/** The calendar day a date string names, at local midnight. */
function calendarDay(value: string) {
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

function longDate(value: string) {
  const date = calendarDay(value)
  if (!date) return String(value).slice(0, 10)
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

/** Whole days from today to the date; negative once it has passed. */
function daysUntil(value: string) {
  const date = calendarDay(value)
  if (!date) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((date.getTime() - today.getTime()) / DAY_MS)
}

/** When the policy ends, in words; worded and coloured when it is close or past. `lead` starts a sentence. */
function EndNote({ endDate, lead }: { endDate?: string | null; lead: boolean }) {
  if (!endDate) return null
  const days = daysUntil(endDate)
  if (days === null) return null
  const say = (text: string) => (lead ? text.charAt(0).toUpperCase() + text.slice(1) : text)
  if (days < 0) {
    return <span className="font-medium text-negative">{say(`expired ${longDate(endDate)}`)}</span>
  }
  if (days <= RENEWAL_WINDOW_DAYS) {
    return (
      <span className="font-medium text-warning">
        {say(days === 0 ? "expires today" : days === 1 ? "expires tomorrow" : `expires in ${days} days`)}
      </span>
    )
  }
  return <span>{say(`ends ${longDate(endDate)}`)}</span>
}

function PolicyAmount({ value, currency }: { value: number; currency: string }) {
  const money = useLedgerMoney(currency)
  return <>{money.format(value)}</>
}

function InsurancePage() {
  const { familyId } = Route.useParams()
  const { scope } = useScope()
  const paging = usePagination([familyId, scope.kind])
  const { data, isLoading, isError, error, refetch } = useInsurance(familyId, scope, paging.page, paging.pageSize)
  const createInsurance = useCreateInsurance(familyId, scope)
  const updateInsurance = useUpdateInsurance(familyId, scope)
  const deleteInsurance = useDeleteInsurance(familyId, scope)
  const money = useLedgerMoney()
  const { rates } = useCurrencies()

  // Create state
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [provider, setProvider] = useState("")
  const [policyNumber, setPolicyNumber] = useState("")
  const [coverage, setCoverage] = useState("")
  const [scheduleMode, setScheduleMode] = useState<"NONE" | "INTERVAL" | "CUSTOM">("NONE")
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [letEveryoneEdit, setLetEveryoneEdit] = useState(false)
  const [totalToPay, setTotalToPay] = useState("")
  const [premiumEvery, setPremiumEvery] = useState("MONTHLY")
  const [nextDate, setNextDate] = useState("")
  const [installments, setInstallments] = useState<{ date: string; amount: string }[]>([
    { date: "", amount: "" },
  ])
  const [documentId, setDocumentId] = useState<string | null>(null)
  const [documentName, setDocumentName] = useState<string | null>(null)

  // Edit state
  const [editOpen, setEditOpen] = useState(false)
  const [editingPolicy, setEditingPolicy] = useState<InsuranceSummary | null>(null)
  const [editName, setEditName] = useState("")
  const [editCategoryId, setEditCategoryId] = useState<string | null>(null)
  const [editProvider, setEditProvider] = useState("")
  const [editPolicyNumber, setEditPolicyNumber] = useState("")
  const [editCoverage, setEditCoverage] = useState("")
  const [editPremium, setEditPremium] = useState("")
  const [editNextDate, setEditNextDate] = useState("")

  const paymentsPerYear: Record<string, number> = { MONTHLY: 12, QUARTERLY: 4, HALF_YEARLY: 2, YEARLY: 1 }
  const emiPreview = (() => {
    const total = Number(totalToPay || 0)
    const n = paymentsPerYear[premiumEvery] || 1
    if (scheduleMode !== "INTERVAL" || total <= 0) return 0
    return Math.round((total / n) * 100) / 100
  })()

  // The policy waiting for a delete confirmation.
  const [deleting, setDeleting] = useState<InsuranceSummary | null>(null)

  const startCreate = () => {
    setName("")
    setProvider("")
    setPolicyNumber("")
    setCoverage("")
    setScheduleMode("NONE")
    setCategoryId(null)
    setLetEveryoneEdit(false)
    setTotalToPay("")
    setPremiumEvery("MONTHLY")
    setNextDate("")
    setInstallments([{ date: "", amount: "" }])
    setDocumentId(null)
    setDocumentName(null)
    setOpen(true)
  }

  const confirmDelete = () => {
    if (!deleting) return
    deleteInsurance.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Insurance deleted")
        setDeleting(null)
      },
      onError: (err) =>
        toast.error(err instanceof ApiError ? err.message : "Failed to delete insurance"),
    })
  }

  const startEdit = (policy: InsuranceSummary) => {
    setEditingPolicy(policy)
    setEditName(policy.insuranceName || "")
    setEditCategoryId(policy.categoryId ?? null)
    setEditProvider(policy.provider || "")
    setEditPolicyNumber(policy.policyNumber || "")
    setEditCoverage(String(policy.coverageAmount ?? ""))
    setEditPremium(String(policy.premiumAmount ?? ""))
    setEditNextDate(policy.nextPremiumDate ? String(policy.nextPremiumDate).slice(0, 10) : "")
    setEditOpen(true)
  }

  const submitCreate = () => {
    const c = Number(coverage || 0)
    if (!name.trim()) {
      toast.error("Enter policy name.")
      return
    }
    if (!categoryId) {
      toast.error("Pick or add a category")
      return
    }
    const total = Number(totalToPay || 0)
    const dated = installments
      .filter((row) => row.date && Number(row.amount) > 0)
      .map((row) => ({ dueDate: new Date(`${row.date}T12:00:00`).toISOString(), amount: Number(row.amount) }))
    if (scheduleMode === "INTERVAL" && (total <= 0 || !nextDate)) {
      toast.error("Enter the yearly premium and the next deduction date.")
      return
    }
    if (scheduleMode === "CUSTOM" && dated.length === 0) {
      toast.error("Add at least one installment date and amount.")
      return
    }
    createInsurance.mutate(
      {
        insurance_name: name.trim(),
        category_id: categoryId,
        let_everyone_edit: scope.kind === "family" ? letEveryoneEdit : false,
        provider: provider.trim() || undefined,
        policy_number: policyNumber.trim() || undefined,
        coverage_amount: c,
        premium_amount: scheduleMode === "INTERVAL" ? emiPreview : 0,
        schedule_mode: scheduleMode,
        annual_premium: scheduleMode === "INTERVAL" ? total : undefined,
        premium_every: scheduleMode === "INTERVAL" ? premiumEvery : undefined,
        next_premium_date: scheduleMode === "INTERVAL" && nextDate ? new Date(`${nextDate}T12:00:00`).toISOString() : undefined,
        installments: scheduleMode === "CUSTOM" ? dated : undefined,
        document_id: documentId || undefined,
        is_personal: scope.kind === "personal",
      },
      {
        onSuccess: () => {
          toast.success("Insurance policy created")
          setOpen(false)
          setName("")
          setProvider("")
          setPolicyNumber("")
          setCoverage("")
          setScheduleMode("NONE")
          setCategoryId(null)
          setLetEveryoneEdit(false)
          setTotalToPay("")
          setPremiumEvery("MONTHLY")
          setNextDate("")
          setInstallments([{ date: "", amount: "" }])
          setDocumentId(null)
          setDocumentName(null)
        },
        onError: (err) => toast.error(err instanceof ApiError ? err.message : "Failed to create insurance"),
      },
    )
  }

  const submitEdit = () => {
    if (!editingPolicy) return
    if (!editName.trim()) {
      toast.error("Enter policy name.")
      return
    }
    if (!editCategoryId) {
      toast.error("Pick or add a category")
      return
    }
    const cov = Number(editCoverage || 0)
    const prem = Number(editPremium || 0)
    if (cov < 0 || prem < 0) {
      toast.error("Enter valid cover and premium amounts.")
      return
    }
    updateInsurance.mutate(
      {
        insuranceId: editingPolicy.id,
        body: {
          insurance_name: editName.trim(),
          category_id: editCategoryId,
          provider: editProvider.trim() || undefined,
          policy_number: editPolicyNumber.trim() || undefined,
          coverage_amount: cov,
          premium_amount: prem,
          next_premium_date: editNextDate ? new Date(editNextDate).toISOString() : undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success("Policy updated")
          setEditOpen(false)
          setEditingPolicy(null)
        },
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Failed to update insurance"),
      },
    )
  }

  const getDocUrl = (docId: string) => {
    if (scope.kind === "personal") {
      return documentsApi.userContentUrl(docId)
    }
    return documentsApi.contentUrl(familyId, docId)
  }

  const items: PolicyRow[] = data?.items ?? []
  const isPersonal = scope.kind === "personal"
  // Totals only cover what is loaded; say so when there is more than one page.
  const onePage = (data?.totalPages ?? 1) <= 1
  let coverTotal: number | null = 0
  for (const policy of items) {
    const rate = policy.currency && money.display ? crossRate(policy.currency, money.display, rates) : null
    if (rate === null || coverTotal === null) {
      coverTotal = null
      break
    }
    coverTotal += Number(policy.coverageAmount || 0) * rate
  }
  const endingSoon = items.filter((policy) => {
    const days = policy.endDate ? daysUntil(policy.endDate) : null
    return days !== null && days >= 0 && days <= RENEWAL_WINDOW_DAYS
  }).length
  const expired = items.filter((policy) => {
    const days = policy.endDate ? daysUntil(policy.endDate) : null
    return days !== null && days < 0
  }).length

  return (
    <AppShell familyId={familyId}>
      <PageHeader
        title={isPersonal ? "Personal insurance" : "Family insurance"}
        description="Health, life, vehicle and property policies: what they cover, what they cost and when they end."
        className="focus-visible:outline-focus"
        actions={
          <>
            <CategoryManageButton
              scope={isPersonal ? "PERSONAL" : "FAMILY"}
              familyId={isPersonal ? undefined : familyId}
              types={["INSURANCE"]}
            />
            <Button onClick={startCreate}>Add policy</Button>
          </>
        }
      />

      <div className="space-y-6 sm:space-y-8">
        {isLoading && (
          <>
            <SkeletonStats count={3} />
            <SkeletonRows rows={3} />
          </>
        )}

        {isError && (
          <ErrorState title="The policies could not be loaded" onRetry={() => void refetch()}>
            {error instanceof ApiError ? error.message : undefined}
          </ErrorState>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="No insurance policies yet"
            action={
              <Button variant="outline" onClick={startCreate}>
                Add policy
              </Button>
            }
          >
            Add health cover, term life, vehicle or property insurance to keep the cover, premiums,
            renewal dates and policy documents in one place.
          </EmptyState>
        )}

        {items.length > 0 && (
          <>
            {/* On a phone the total keeps the width it needs; the count takes what is left. */}
            <StatRow className="max-sm:grid-cols-[minmax(0,1fr)_auto]">
              <Stat
                label={onePage ? "Total cover" : "Cover on this page"}
                value={
                  coverTotal === null || !money.display
                    ? "Not available"
                    : formatCurrency(coverTotal, { currency: money.display })
                }
              />
              <Stat label="Policies" value={data?.total ?? items.length} />
              <Stat
                label={`Ending within ${RENEWAL_WINDOW_DAYS} days`}
                value={endingSoon}
                hint={expired > 0 ? `${expired} already expired` : undefined}
                className="max-sm:col-span-2"
              />
            </StatRow>

            <div>
              <ListPanel>
                {items.map((policy) => {
                  const premium = Number(policy.premiumAmount)
                  const every = policy.premiumEvery ? EVERY_LABEL[policy.premiumEvery] ?? policy.premiumEvery.toLowerCase() : null
                  const facts = [policy.provider, policy.categoryName || "No category"].filter(Boolean).join(", ")
                  return (
                    <ListRow
                      key={policy.id}
                      className="items-start sm:items-center"
                      title={
                        <>
                          {policy.insuranceName}
                          {policy.isPersonal && !isPersonal && (
                            <span className="ml-2 rounded-[6px] bg-secondary px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                              Personal
                            </span>
                          )}
                        </>
                      }
                      meta={
                        <>
                          <span className="w-full min-w-0 break-words">
                            {facts}
                            {policy.policyNumber && (
                              <>
                                {facts ? ", policy " : "Policy "}
                                <span className="code whitespace-nowrap text-foreground">{policy.policyNumber}</span>
                              </>
                            )}
                          </span>
                          <span className="w-full min-w-0">
                            {premium > 0 && (
                              <>
                                Premium <span className="fig text-foreground"><PolicyAmount value={premium} currency={policy.currency} /></span>
                                {every ? ` ${every}` : ""}
                              </>
                            )}
                            {policy.nextPremiumDate && (
                              <>{premium > 0 ? ", next due " : "Next premium due "}{longDate(policy.nextPremiumDate)}</>
                            )}
                            {policy.endDate && (premium > 0 || policy.nextPremiumDate) && ", "}
                            <EndNote endDate={policy.endDate} lead={!(premium > 0 || policy.nextPremiumDate)} />
                          </span>
                          {policy.documentId && (
                            <a
                              href={getDocUrl(policy.documentId)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-4 max-sm:hidden"
                            >
                              <PaperclipIcon className="size-3" aria-hidden />
                              Policy document
                            </a>
                          )}
                        </>
                      }
                      value={<Money value={Number(policy.coverageAmount)} currency={policy.currency} />}
                      valueHint="cover"
                      actions={
                        <>
                          <span className="flex max-sm:hidden">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${policy.insuranceName}`}
                              onClick={() => startEdit(policy)}
                            >
                              <PencilIcon aria-hidden />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${policy.insuranceName}`}
                              onClick={() => setDeleting(policy)}
                            >
                              <Trash2Icon aria-hidden />
                            </Button>
                          </span>
                          <span className="pt-1.5 sm:hidden">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Actions for ${policy.insuranceName}`}
                                >
                                  <MoreVerticalIcon aria-hidden />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => startEdit(policy)}>
                                  <PencilIcon aria-hidden /> Edit
                                </DropdownMenuItem>
                                {policy.documentId && (
                                  <DropdownMenuItem asChild>
                                    <a href={getDocUrl(policy.documentId)} target="_blank" rel="noreferrer">
                                      <PaperclipIcon aria-hidden /> Policy document
                                    </a>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(policy)}>
                                  <Trash2Icon aria-hidden /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </span>
                        </>
                      }
                    />
                  )
                })}
              </ListPanel>
              <PageBar state={paging} data={data} />
            </div>
          </>
        )}
      </div>

      {open && (
        <FosModalOverlay>
          <FosModalPanel
            title="Add policy"
            description="A family or personal policy, its premium schedule and the policy document."
            onClose={() => setOpen(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={submitCreate} disabled={createInsurance.isPending}>
                  Save policy
                </Button>
              </>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Policy name" className="sm:col-span-2">
                {({ id }) => (
                  <Input
                    id={id}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Star Health Comprehensive, HDFC Life term plan"
                  />
                )}
              </Field>

              <Field label="Insurer" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder="Star Health, HDFC ERGO, LIC"
                  />
                )}
              </Field>

              <Field label="Policy number" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="POL-99201948"
                    className="code"
                  />
                )}
              </Field>

              <Field label="Cover amount" help={<AmountHint value={coverage} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={coverage}
                    onChange={(e) => setCoverage(e.target.value)}
                    placeholder="1000000.00"
                    className="fig"
                  />
                )}
              </Field>

              <CategoryPicker
                scope={scope.kind === "personal" ? "PERSONAL" : "FAMILY"}
                categoryType="INSURANCE"
                familyId={familyId}
                value={categoryId}
                onSelect={(cat) => setCategoryId(cat?.id ?? null)}
                label="Category"
                allowClear={false}
                className="sm:col-span-2"
              />
              {!categoryId && <p className="text-xs text-negative sm:col-span-2">Pick or add a category</p>}

              <fieldset className="grid min-w-0 gap-4 border-t border-border pt-4 sm:col-span-2 sm:grid-cols-2">
                <legend className="sr-only">Premium schedule</legend>
                <Field label="How premiums are paid" className="sm:col-span-2">
                  {({ id }) => (
                    <NativeSelect
                      id={id}
                      value={scheduleMode}
                      onChange={(e) => setScheduleMode(e.target.value as "NONE" | "INTERVAL" | "CUSTOM")}
                    >
                      <option value="NONE">No automatic payments</option>
                      <option value="INTERVAL">Yearly premium, split by interval</option>
                      <option value="CUSTOM">I will enter each installment date</option>
                    </NativeSelect>
                  )}
                </Field>

                {scheduleMode === "INTERVAL" && (
                  <>
                    <Field label="Yearly premium" help={<AmountHint value={totalToPay} />}>
                      {({ id }) => (
                        <Input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          value={totalToPay}
                          onChange={(e) => setTotalToPay(e.target.value)}
                          placeholder="0.00"
                          className="fig"
                        />
                      )}
                    </Field>
                    <Field label="Paid">
                      {({ id }) => (
                        <NativeSelect id={id} value={premiumEvery} onChange={(e) => setPremiumEvery(e.target.value)}>
                          <option value="MONTHLY">Monthly</option>
                          <option value="QUARTERLY">Quarterly</option>
                          <option value="HALF_YEARLY">Half-yearly</option>
                          <option value="YEARLY">Yearly</option>
                        </NativeSelect>
                      )}
                    </Field>
                    <Field
                      label="Next deduction date"
                      className="sm:col-span-2"
                      help={
                        emiPreview > 0 ? (
                          <>
                            Each installment is <span className="fig font-medium text-foreground">{money.formatLedger(emiPreview)}</span>.
                            The last one in the year takes any rounding difference.
                          </>
                        ) : undefined
                      }
                    >
                      {({ id, describedBy }) => (
                        <Input
                          id={id}
                          type="date"
                          aria-describedby={describedBy}
                          value={nextDate}
                          onChange={(e) => setNextDate(e.target.value)}
                        />
                      )}
                    </Field>
                  </>
                )}

                {scheduleMode === "CUSTOM" && (
                  <div className="min-w-0 space-y-3 sm:col-span-2">
                    <p className="text-sm font-medium">Installments</p>
                    {installments.map((row, index) => (
                      <div key={index} className="grid gap-2 sm:grid-cols-2">
                        <Input
                          type="date"
                          aria-label={`Installment ${index + 1} date`}
                          value={row.date}
                          onChange={(e) =>
                            setInstallments((rows) => rows.map((r, i) => (i === index ? { ...r, date: e.target.value } : r)))
                          }
                        />
                        <div className="min-w-0">
                          <Input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            aria-label={`Installment ${index + 1} amount`}
                            placeholder="Amount"
                            value={row.amount}
                            onChange={(e) =>
                              setInstallments((rows) => rows.map((r, i) => (i === index ? { ...r, amount: e.target.value } : r)))
                            }
                            className="fig"
                          />
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            <AmountHint value={row.amount} />
                          </p>
                        </div>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInstallments((rows) => [...rows, { date: "", amount: "" }])}
                    >
                      <PlusIcon aria-hidden /> Add date
                    </Button>
                  </div>
                )}
              </fieldset>

              <DocumentUploader
                documentId={documentId}
                documentName={documentName}
                onDocumentChange={(id, name) => {
                  setDocumentId(id)
                  setDocumentName(name ?? null)
                }}
                familyId={familyId}
                isPersonal={scope.kind === "personal"}
                label="Policy document"
                hint="Attach policy schedule, bond, or health card"
                className="sm:col-span-2"
              />

              {scope.kind === "family" && (
                <div className="sm:col-span-2">
                  <LetEveryoneEditSection
                    allowed
                    checked={letEveryoneEdit}
                    onCheckedChange={setLetEveryoneEdit}
                    allowedDescription="On: any family member can change this policy. Off: only you and the family head."
                  />
                </div>
              )}
            </div>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {editOpen && (
        <FosModalOverlay>
          <FosModalPanel
            title="Edit policy"
            description="Update the details and premium of this policy."
            onClose={() => setEditOpen(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={submitEdit} disabled={updateInsurance.isPending}>
                  Save changes
                </Button>
              </>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Policy name" className="sm:col-span-2">
                {({ id }) => (
                  <Input
                    id={id}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Policy name"
                  />
                )}
              </Field>

              <CategoryPicker
                scope={scope.kind === "personal" ? "PERSONAL" : "FAMILY"}
                categoryType="INSURANCE"
                familyId={familyId}
                value={editCategoryId}
                onSelect={(cat) => setEditCategoryId(cat?.id ?? null)}
                label="Category"
                allowClear={false}
                className="sm:col-span-2"
              />

              <Field label="Insurer" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    value={editProvider}
                    onChange={(e) => setEditProvider(e.target.value)}
                    placeholder="Insurer"
                  />
                )}
              </Field>

              <Field label="Policy number" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    value={editPolicyNumber}
                    onChange={(e) => setEditPolicyNumber(e.target.value)}
                    placeholder="Policy number"
                    className="code"
                  />
                )}
              </Field>

              <Field label="Cover amount" help={<AmountHint value={editCoverage} currency={editingPolicy?.currency} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={editCoverage}
                    onChange={(e) => setEditCoverage(e.target.value)}
                    placeholder="0.00"
                    className="fig"
                  />
                )}
              </Field>

              <Field label="Premium amount" help={<AmountHint value={editPremium} currency={editingPolicy?.currency} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={editPremium}
                    onChange={(e) => setEditPremium(e.target.value)}
                    placeholder="0.00"
                    className="fig"
                  />
                )}
              </Field>

              <Field label="Next premium date" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    type="date"
                    value={editNextDate}
                    onChange={(e) => setEditNextDate(e.target.value)}
                  />
                )}
              </Field>
            </div>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {deleting && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Delete this policy?"
            onClose={() => setDeleting(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setDeleting(null)}>
                  Keep policy
                </Button>
                <Button variant="destructive" onClick={confirmDelete} disabled={deleteInsurance.isPending}>
                  Delete policy
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{deleting.insuranceName}</span> and its
              premium schedule will be removed. This cannot be undone.
            </p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </AppShell>
  )
}
