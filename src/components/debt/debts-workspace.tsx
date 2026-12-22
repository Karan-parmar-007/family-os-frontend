import { useState } from 'react'
import { CategoryManageButton } from '#/components/common/category-manager'
import { ListPanel, ListRow } from '#/components/app/list'
import { Money } from '#/components/app/money'
import { FilterBar, PageHeader } from '#/components/app/page'
import { Stat, StatRow } from '#/components/app/stat'
import { EmptyState, ErrorState, SkeletonRows, SkeletonStats } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { PageBar } from '#/components/ui/list-pagination'
import { useCategories } from '#/hooks/api/use-categories'
import { useDebounced } from '#/hooks/use-debounced'
import { usePagination } from '#/lib/api/pagination'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { DebtDetailSheet } from './debt-detail-sheet'
import { DebtFormDialog } from './debt-form-dialog'
import { useDebtSummary, useDebts, type Debt, type DebtScope } from './debt-api'

function longDate(value: string) {
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function DebtsWorkspace({
  familyId,
  scope: scopeProp,
  hideTitle,
}: {
  familyId: string
  scope?: { kind: 'family' | 'personal'; familyId?: string }
  hideTitle?: boolean
}) {
  const isPersonal = scopeProp?.kind === 'personal'
  const scope: DebtScope = isPersonal ? 'PERSONAL' : 'FAMILY'
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const [status, setStatus] = useState('')
  const [overdue, setOverdue] = useState(false)
  const paging = usePagination([familyId, scope, q, status, overdue])
  const list = useDebts(scope, isPersonal ? undefined : familyId, {
    ...paging.params,
    q: q || undefined,
    status: status || undefined,
    overdue: overdue || undefined,
  })
  const summary = useDebtSummary(scope, isPersonal ? undefined : familyId)
  const money = useLedgerMoney()
  const categories = useCategories({
    scope,
    categoryType: 'DEBT',
    familyId: isPersonal ? undefined : familyId,
    pageSize: 100,
  })
  const categoryName = (id?: string | null) => categories.data?.items.find((item) => item.id === id)?.name

  const [createOpen, setCreateOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editDebt, setEditDebt] = useState<Debt | null>(null)

  const debts = list.data?.items ?? []
  const firstLoad = list.isPending && debts.length === 0

  return (
    <div>
      {hideTitle ? (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <CategoryManageButton scope={scope} familyId={isPersonal ? undefined : familyId} types={['DEBT']} />
          <Button onClick={() => setCreateOpen(true)}>Add debt</Button>
        </div>
      ) : (
        <PageHeader
          title={isPersonal ? 'Debts' : 'Household debts'}
          description={isPersonal ? 'What you owe, and what is left to pay.' : 'What the household owes, and what is left to pay.'}
          actions={
            <>
              <CategoryManageButton scope={scope} familyId={isPersonal ? undefined : familyId} types={['DEBT']} />
              <Button onClick={() => setCreateOpen(true)}>Add debt</Button>
            </>
          }
        />
      )}

      <div className="space-y-6">
        {summary.isPending && !summary.data ? (
          <SkeletonStats count={2} />
        ) : summary.isError ? (
          <ErrorState title="The debt totals could not be loaded" onRetry={() => void summary.refetch()} />
        ) : (
          <StatRow>
            <Stat
              label="You owe"
              value={summary.data ? money.format(summary.data.borrowed.remaining) : 'Not available'}
              hint={summary.data ? `${summary.data.borrowed.openCount} open` : undefined}
            />
            <Stat
              label="Overdue"
              value={summary.data ? summary.data.overdueCount : 'Not available'}
              tone={summary.data && summary.data.overdueCount > 0 ? 'negative' : 'default'}
              hint={
                summary.data?.nextDue
                  ? `Next due ${longDate(summary.data.nextDue.dueDate)}: ${summary.data.nextDue.name}`
                  : 'Nothing due'
              }
            />
          </StatRow>
        )}

        <FilterBar>
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search debts"
            aria-label="Search debts"
            className="sm:max-w-xs"
          />
          <NativeSelect aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="SETTLED">Settled</option>
          </NativeSelect>
          <NativeSelect
            aria-label="Overdue"
            value={overdue ? 'overdue' : ''}
            onChange={(e) => setOverdue(e.target.value === 'overdue')}
          >
            <option value="">Any due date</option>
            <option value="overdue">Overdue only</option>
          </NativeSelect>
        </FilterBar>

        {firstLoad ? (
          <SkeletonRows rows={3} />
        ) : list.isError ? (
          <ErrorState title="The debts could not be loaded" onRetry={() => void list.refetch()}>
            {list.error instanceof Error ? list.error.message : 'Try again.'}
          </ErrorState>
        ) : debts.length === 0 ? (
          <EmptyState title="No debts yet" action={<Button variant="outline" onClick={() => setCreateOpen(true)}>Add debt</Button>}>
            Loans you have taken are listed here, each with what is left and the payments made against it.
          </EmptyState>
        ) : (
          <ListPanel>
            {debts.map((debt) => (
              <ListRow
                key={debt.id}
                title={debt.name}
                meta={
                  <>
                    {debt.counterparty && <span>{debt.counterparty}</span>}
                    {categoryName(debt.categoryId) && <span>{categoryName(debt.categoryId)}</span>}
                    {debt.isOverdue ? (
                      <span className="text-negative">Overdue</span>
                    ) : debt.dueDate ? (
                      <span>Due {longDate(debt.dueDate)}</span>
                    ) : null}
                    <span>{Math.round(debt.progressPct)}% paid</span>
                  </>
                }
                value={<Money value={debt.remainingAmount} />}
                valueHint={debt.status === 'SETTLED' ? 'Settled' : 'Left to pay'}
                onClick={() => setOpenId(debt.id)}
              />
            ))}
          </ListPanel>
        )}
        <PageBar state={paging} data={list.data} />
      </div>

      {createOpen && (
        <DebtFormDialog
          mode={{ type: 'create' }}
          scope={scope}
          familyId={isPersonal ? undefined : familyId}
          onClose={() => setCreateOpen(false)}
        />
      )}
      {openId && !editDebt && (
        <DebtDetailSheet
          debtId={openId}
          onClose={() => setOpenId(null)}
          onEdit={() => {
            const debt = debts.find((item) => item.id === openId)
            if (debt) setEditDebt(debt)
          }}
        />
      )}
      {editDebt && (
        <DebtFormDialog
          mode={{ type: 'edit', debt: editDebt }}
          scope={scope}
          familyId={isPersonal ? undefined : familyId}
          onClose={() => setEditDebt(null)}
        />
      )}
    </div>
  )
}
