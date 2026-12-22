import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  DownloadIcon,
  MoreHorizontalIcon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react'
import { Field } from '#/components/app/field'
import { ListPanel, ListRow } from '#/components/app/list'
import { Money } from '#/components/app/money'
import { FilterBar, PageHeader, Panel, Section } from '#/components/app/page'
import { Stat, StatRow } from '#/components/app/stat'
import { EmptyState, ErrorState, SkeletonBlock, SkeletonRows, SkeletonStats } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Input } from '#/components/ui/input'
import { PageBar } from '#/components/ui/list-pagination'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { NativeSelect } from '#/components/ui/native-select'
import { CategoryManageButton } from '#/components/common/category-manager'
import { MoneyEntryDialog, type EntryDialogMode } from '#/components/money/money-entry-dialog'
import { frequencyLabel, perMonth } from '#/components/common/frequency-selector'
import { useFamilyMembers } from '#/hooks/api/use-families'
import { useCategories } from '#/hooks/api/use-categories'
import {
  useMoneyEvents,
  useMoneyMutations,
  useMoneyRules,
  type MoneyEvent,
  type MoneyKind,
  type MoneyRule,
  type MoneyScope,
} from '#/hooks/api/use-money'
import { apiFetch } from '#/lib/api/client'
import { documentsApi } from '#/lib/api/endpoints/documents'
import type { Page } from '#/lib/api/pagination'
import { usePagination } from '#/lib/api/pagination'
import { formatDate, inputToEndOfDayIso, inputToIso } from '#/lib/dates'
import { useDebounced } from '#/hooks/use-debounced'

interface MoneyWorkspaceProps {
  kind: MoneyKind
  familyId?: string
  isPersonal?: boolean
}

type Timeline = 'all' | '7d' | '30d' | '90d' | 'month' | 'custom'
type SourceFilter = '' | 'ONE_TIME' | 'RECURRING'
type PendingDelete = { title: string; label: string; run: () => Promise<unknown> }

/** "Nov 18" this year, "Nov 18, 2025" otherwise: the ledger reads by day. */
function shortDate(iso: string) {
  const d = new Date(iso)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString(undefined, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
}

function daysAgoIso(days: number) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

function startOfMonthIso() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString()
}

function csvEscape(value: string | number) {
  const raw = String(value ?? '')
  if (/[",\n]/.test(raw)) return `"${raw.replace(/"/g, '""')}"`
  return raw
}

export function MoneyWorkspace({ kind, familyId, isPersonal }: MoneyWorkspaceProps) {
  const isIncome = kind === 'INCOME'
  const scope: MoneyScope = isPersonal ? 'PERSONAL' : 'FAMILY'
  const { data: membersData } = useFamilyMembers(familyId || '')
  const members = membersData?.items ?? []

  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const [source, setSource] = useState<SourceFilter>('')
  const [categoryId, setCategoryId] = useState('')
  const [timeline, setTimeline] = useState<Timeline>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [dialog, setDialog] = useState<EntryDialogMode | null>(null)
  const [historyRule, setHistoryRule] = useState<MoneyRule | null>(null)
  const [exporting, setExporting] = useState(false)

  const rulesPage = usePagination([scope, familyId, kind, q])
  const eventsPage = usePagination([scope, familyId, kind, q, source, categoryId, timeline, customFrom, customTo])

  const dateBounds = useMemo(() => {
    if (timeline === '7d') return { fromDate: daysAgoIso(7), toDate: undefined as string | undefined }
    if (timeline === '30d') return { fromDate: daysAgoIso(30), toDate: undefined }
    if (timeline === '90d') return { fromDate: daysAgoIso(90), toDate: undefined }
    if (timeline === 'month') return { fromDate: startOfMonthIso(), toDate: undefined }
    if (timeline === 'custom') {
      return {
        fromDate: customFrom ? inputToIso(customFrom) : undefined,
        toDate: customTo ? inputToEndOfDayIso(customTo) : undefined,
      }
    }
    return { fromDate: undefined, toDate: undefined }
  }, [timeline, customFrom, customTo])

  const rulesQuery = useMoneyRules(scope, familyId, kind, rulesPage.params, q)
  const overviewQuery = useMoneyRules(scope, familyId, kind, { page: 1, page_size: 100 })
  const eventsQuery = useMoneyEvents(scope, familyId, kind, eventsPage.params, {
    source: source || undefined,
    categoryId: categoryId || undefined,
    q,
    ...dateBounds,
  })
  const historyQuery = useMoneyEvents(scope, familyId, kind, { page: 1, page_size: 50 }, {
    ruleId: historyRule?.id ?? '',
  })
  const { data: categories } = useCategories({ scope, categoryType: kind, familyId, pageSize: 100 })
  const { updateRule, deleteRule, deleteEvent } = useMoneyMutations()

  const categoryName = (id?: string | null) => categories?.items.find((c) => c.id === id)?.name
  const memberName = (userId?: string | null) => members.find((m) => m.id === userId)?.name || 'Member'

  const rules = rulesQuery.data?.items ?? []
  const events = eventsQuery.data?.items ?? []
  const activeRules = (overviewQuery.data?.items ?? []).filter((r) => r.status === 'ACTIVE')
  const projected = activeRules.reduce((sum, r) => sum + r.amount * perMonth(r.frequency, r.everyN), 0)
  const projectionCapped = (overviewQuery.data?.total ?? 0) > 100

  const docUrl = (docId: string) =>
    isPersonal || !familyId ? documentsApi.userContentUrl(docId) : documentsApi.contentUrl(familyId, docId)

  // Deleting asks first in an in-app dialog; on confirm it runs exactly as before.
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [removing, setRemoving] = useState(false)
  const confirmDelete = (label: string, run: () => Promise<unknown>, title = 'Delete this entry?') =>
    setPendingDelete({ title, label, run })
  const runPendingDelete = async () => {
    if (!pendingDelete) return
    setRemoving(true)
    try {
      await pendingDelete.run()
      toast.success('Removed')
      setPendingDelete(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove it')
    } finally {
      setRemoving(false)
    }
  }

  const setStatus = async (rule: MoneyRule, status: 'ACTIVE' | 'PAUSED') => {
    try {
      await updateRule.mutateAsync({ id: rule.id, body: { status } })
      toast.success(status === 'PAUSED' ? 'Paused' : 'Resumed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update it')
    }
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const collected: MoneyEvent[] = []
      let page = 1
      let totalPages = 1
      do {
        const res = await apiFetch<Page<MoneyEvent>>('/api/familyos/money/events', {
          params: {
            scope,
            family_id: scope === 'FAMILY' ? familyId : undefined,
            kind,
            source: source || undefined,
            category_id: categoryId || undefined,
            q: q || undefined,
            from_date: dateBounds.fromDate,
            to_date: dateBounds.toDate,
            page,
            page_size: 100,
          },
        })
        collected.push(...res.items)
        totalPages = res.totalPages
        page += 1
      } while (page <= totalPages && page <= 50)
      if (collected.length === 0) {
        toast.error('Nothing to export for these filters')
        return
      }
      const headers = ['Date', 'Name', 'Source', 'Category', 'Amount', 'Overdrawn', 'Kind']
      const rows = collected.map((e) => [
        formatDate(e.occurredAt),
        e.name,
        e.ruleId ? 'Recurring' : 'One-time',
        categoryName(e.categoryId) || '',
        e.amount.toFixed(2),
        e.isOverdrawn ? 'yes' : '',
        e.kind,
      ])
      const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${isIncome ? 'income' : 'expense'}-logs-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Exported ${collected.length} rows`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  const sign = (value: number) => (isIncome ? value : -value)
  const noun = isIncome ? 'income' : 'expense'
  const addLabel = `Add ${noun}`
  const title = `${isPersonal ? 'Personal' : 'Family'} ${isIncome ? 'income' : 'expenses'}`
  const filtered = Boolean(q || source || categoryId || timeline !== 'all')

  return (
    <div>
      <PageHeader
        title={title}
        description="One-time entries post immediately. Recurring ones post at 18:00 on each due date."
        actions={
          <>
            <CategoryManageButton scope={scope} familyId={familyId} types={[kind]} />
            <Button onClick={() => setDialog({ type: 'create' })}>
              <PlusIcon aria-hidden />
              {addLabel}
            </Button>
          </>
        }
      />

      <div className="space-y-6 sm:space-y-8">
        {overviewQuery.isPending ? (
          <SkeletonStats count={3} />
        ) : (
          <StatRow className="max-sm:[&>*:last-child]:col-span-2 max-sm:[&>*:last-child]:border-l-0">
            <Stat
              label="Projected monthly"
              value={overviewQuery.isError ? '—' : <Money value={sign(projected)} signed />}
              hint={
                overviewQuery.isError
                  ? 'Recurring rules could not be loaded'
                  : projectionCapped
                    ? 'From the first 100 active rules'
                    : 'From active recurring rules'
              }
            />
            <Stat
              label="Matching entries"
              value={eventsQuery.isPending ? <SkeletonBlock className="mt-1 h-7 w-12" /> : eventsQuery.data?.total ?? 0}
              hint={filtered ? 'With the filters below' : 'In the log, all time'}
            />
            <Stat
              label="Recurring rules"
              value={activeRules.length}
              hint="Active"
            />
          </StatRow>
        )}

        <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] xl:items-start">
          <Section
            title="Recurring"
            description={`${rulesQuery.data?.total ?? 0} ${rulesQuery.data?.total === 1 ? 'rule' : 'rules'}`}
            action={
              <Button variant="ghost" size="sm" onClick={() => setDialog({ type: 'create', recurring: true })}>
                <PlusIcon aria-hidden />
                Add recurring
              </Button>
            }
            className="xl:order-2"
          >
            {rulesQuery.isLoading ? (
              <SkeletonRows rows={2} />
            ) : rulesQuery.isError ? (
              <ErrorState title="The recurring rules could not be loaded" onRetry={() => void rulesQuery.refetch()} />
            ) : rules.length === 0 ? (
              <EmptyState
                title={q ? 'No recurring rule matches this search' : `No recurring ${isIncome ? 'income' : 'expenses'} yet`}
                action={
                  <Button variant="outline" onClick={() => setDialog({ type: 'create', recurring: true })}>
                    Add recurring {noun}
                  </Button>
                }
              >
                {isIncome ? 'Salary, rent received and dividends' : 'Rent, bills and subscriptions'} post into the log on their due date.
              </EmptyState>
            ) : (
              <>
                <ListPanel>
                  {rules.map((rule) => (
                    <ListRow
                      key={rule.id}
                      onClick={() => (rule.canEdit ? setDialog({ type: 'rule', rule }) : setHistoryRule(rule))}
                      title={rule.name}
                      meta={
                        <>
                          <span>
                            {frequencyLabel(rule.frequency, rule.everyN)}, next {shortDate(rule.nextRunAt)}
                          </span>
                          {rule.status === 'PAUSED' && <span className="font-medium text-warning">Paused</span>}
                          {rule.debtId && <span>Debt EMI</span>}
                          {rule.insuranceId && <span>Insurance</span>}
                          {rule.documentId && (
                            <span className="inline-flex items-center gap-0.5">
                              <PaperclipIcon className="size-3" aria-hidden />
                              <span className="sr-only">Has a document</span>
                            </span>
                          )}
                        </>
                      }
                      value={<Money value={sign(rule.amount)} signed />}
                      valueHint={categoryName(rule.categoryId) ?? `${rule.runCount} posted`}
                      actions={
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`More for ${rule.name}`} className="text-muted-foreground">
                              <MoreHorizontalIcon aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="min-w-48">
                            <div className="px-2 py-1.5 text-xs text-muted-foreground">
                              <p>Next on {formatDate(rule.nextRunAt)}, {rule.runCount} posted</p>
                              {categoryName(rule.categoryId) && <p>Category: {categoryName(rule.categoryId)}</p>}
                              {scope === 'FAMILY' && rule.parties.length > 0 && (
                                <p>
                                  {isIncome ? 'Earned by ' : 'Used by '}
                                  {rule.parties.map((p) => (p.partyType === 'FAMILY' ? 'Household' : memberName(p.userId))).join(', ')}
                                </p>
                              )}
                            </div>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => setHistoryRule(rule)}>Run history</DropdownMenuItem>
                            {rule.documentId && (
                              <DropdownMenuItem asChild>
                                <a href={docUrl(rule.documentId)} target="_blank" rel="noreferrer">
                                  Open document
                                </a>
                              </DropdownMenuItem>
                            )}
                            {rule.canEdit && (
                              <>
                                <DropdownMenuItem onSelect={() => setDialog({ type: 'rule', rule })}>
                                  Edit future runs
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => setStatus(rule, rule.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED')}
                                >
                                  {rule.status === 'PAUSED' ? 'Resume' : 'Pause'}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() =>
                                    confirmDelete(
                                      'Stop this recurring item? Past entries stay in the log.',
                                      () => deleteRule.mutateAsync(rule.id),
                                      `Delete "${rule.name}"?`,
                                    )
                                  }
                                >
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      }
                    />
                  ))}
                </ListPanel>
                <PageBar state={rulesPage} data={rulesQuery.data} />
              </>
            )}
          </Section>

          <Section
            title="Log"
            action={
              <Button type="button" variant="outline" size="sm" disabled={exporting} onClick={exportCsv}>
                <DownloadIcon aria-hidden />
                {exporting ? 'Exporting…' : 'Export CSV'}
              </Button>
            }
            className="xl:order-1"
          >
            <FilterBar>
              <Field label="Search" className="col-span-2 sm:flex-[2_1_14rem]">
                {({ id }) => (
                  <Input
                    id={id}
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Name"
                    className="pointer-coarse:h-11"
                  />
                )}
              </Field>
              <Field label="Source" className="sm:flex-[1_1_9rem]">
                {({ id }) => (
                  <NativeSelect
                    id={id}
                    value={source}
                    onChange={(e) => setSource(e.target.value as SourceFilter)}
                    className="pointer-coarse:h-11"
                  >
                    <option value="">All</option>
                    <option value="ONE_TIME">One-time</option>
                    <option value="RECURRING">Recurring runs</option>
                  </NativeSelect>
                )}
              </Field>
              <Field label="Category" className="sm:flex-[1_1_9rem]">
                {({ id }) => (
                  <NativeSelect
                    id={id}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="pointer-coarse:h-11"
                  >
                    <option value="">All categories</option>
                    {(categories?.items ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Timeline" className="col-span-2 sm:flex-[1_1_9rem]">
                {({ id }) => (
                  <NativeSelect
                    id={id}
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value as Timeline)}
                    className="pointer-coarse:h-11"
                  >
                    <option value="all">All time</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                    <option value="month">This month</option>
                    <option value="custom">Custom range</option>
                  </NativeSelect>
                )}
              </Field>
              {timeline === 'custom' && (
                <>
                  <Field label="From" className="sm:flex-[1_1_9rem]">
                    {({ id }) => (
                      <Input id={id} type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                    )}
                  </Field>
                  <Field label="To" className="sm:flex-[1_1_9rem]">
                    {({ id }) => (
                      <Input id={id} type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
                    )}
                  </Field>
                </>
              )}
            </FilterBar>

            {eventsQuery.isLoading ? (
              <SkeletonRows rows={6} />
            ) : eventsQuery.isError ? (
              <ErrorState title="The log could not be loaded" onRetry={() => void eventsQuery.refetch()} />
            ) : events.length === 0 ? (
              <EmptyState
                title={filtered ? 'Nothing matches these filters' : `No ${noun} logged yet`}
                action={
                  <Button variant="outline" onClick={() => setDialog({ type: 'create' })}>
                    {addLabel}
                  </Button>
                }
              >
                One-time entries show up here immediately. Recurring ones appear after they post.
              </EmptyState>
            ) : (
              <>
                <Panel padded={false}>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th scope="col">Entry</th>
                        <th scope="col" className="max-sm:hidden">Category</th>
                        <th scope="col" className="max-sm:hidden">Date</th>
                        <th scope="col" className="num">Amount</th>
                        <th scope="col" className="w-0">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((event) => {
                        const cat = categoryName(event.categoryId)
                        return (
                          <tr key={event.id}>
                            <td className="w-full max-w-0 sm:max-w-[18rem]">
                              <span className="block truncate font-medium">{event.name}</span>
                              <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                                <span className="min-w-0 truncate">
                                  <span className="sm:hidden">
                                    {shortDate(event.occurredAt)}
                                    {cat ? `, ${cat}` : ''},{' '}
                                  </span>
                                  {event.ruleId ? 'Recurring' : 'One-time'}
                                </span>
                                {event.isOverdrawn && <span className="font-medium text-warning">Overdrawn</span>}
                                {event.documentId && (
                                  <a
                                    href={docUrl(event.documentId)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-0.5 text-brand underline-offset-2 hover:underline"
                                  >
                                    <PaperclipIcon className="size-3" aria-hidden />
                                    Document
                                  </a>
                                )}
                              </span>
                            </td>
                            <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">{cat ?? 'Uncategorised'}</td>
                            <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                              {shortDate(event.occurredAt)}
                            </td>
                            <td className="num font-medium">
                              <Money value={sign(event.amount)} signed />
                            </td>
                            <td className="!pl-0 !pr-1 sm:!pr-2">
                              {event.canEdit && (
                                <div className="flex justify-end">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setDialog({ type: 'event', event })}
                                    aria-label={`Edit ${event.name}`}
                                    className="text-muted-foreground max-sm:hidden"
                                  >
                                    <PencilIcon aria-hidden />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      confirmDelete('Remove this entry? Its effect on the balance is reversed.', () =>
                                        deleteEvent.mutateAsync(event.id),
                                      `Delete "${event.name}"?`)
                                    }
                                    aria-label={`Delete ${event.name}`}
                                    className="text-muted-foreground max-sm:hidden"
                                  >
                                    <Trash2Icon aria-hidden />
                                  </Button>
                                  {/* On a phone the two actions fold into one menu to leave room for the name. */}
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Actions for ${event.name}`}
                                        className="text-muted-foreground sm:hidden"
                                      >
                                        <MoreHorizontalIcon aria-hidden />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onSelect={() => setDialog({ type: 'event', event })}>
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        variant="destructive"
                                        onSelect={() =>
                                          confirmDelete('Remove this entry? Its effect on the balance is reversed.', () =>
                                            deleteEvent.mutateAsync(event.id),
                                          `Delete "${event.name}"?`)
                                        }
                                      >
                                        Delete
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </Panel>
                <PageBar state={eventsPage} data={eventsQuery.data} />
              </>
            )}
          </Section>
        </div>
      </div>

      {dialog && (
        <MoneyEntryDialog
          mode={dialog}
          kind={kind}
          scope={scope}
          familyId={familyId}
          members={members}
          onClose={() => setDialog(null)}
        />
      )}

      {historyRule && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title={historyRule.name}
            description="Posted runs. Deleting one from the log reverses that amount."
            onClose={() => setHistoryRule(null)}
          >
            {historyQuery.isPending ? (
              <div className="space-y-2" aria-hidden>
                <SkeletonBlock className="h-9 w-full" />
                <SkeletonBlock className="h-9 w-full" />
              </div>
            ) : historyQuery.isError ? (
              <ErrorState title="The run history could not be loaded" onRetry={() => void historyQuery.refetch()} />
            ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing posted yet. The next run is on {formatDate(historyRule.nextRunAt)}.</p>
            ) : (
              <ul className="divide-y divide-border border-y border-border">
                {(historyQuery.data?.items ?? []).map((event) => (
                  <li key={event.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-muted-foreground">{formatDate(event.occurredAt)}</span>
                    <Money value={sign(event.amount)} signed className="font-medium" />
                  </li>
                ))}
              </ul>
            )}
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {pendingDelete && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title={pendingDelete.title}
            onClose={removing ? undefined : () => setPendingDelete(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={removing}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => void runPendingDelete()} disabled={removing}>
                  {removing ? 'Deleting…' : 'Delete'}
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">{pendingDelete.label}</p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </div>
  )
}
