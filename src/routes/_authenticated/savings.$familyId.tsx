import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AppShell } from '#/components/layout/app-shell'
import { PageHeader, Section } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import {
  BalanceFigure,
  BalancePanel,
  BalancePanelSkeleton,
} from '#/components/savings/balance-panel'
import { LedgerTable } from '#/components/savings/ledger-table'
import { GlobalSavingsCard } from '#/components/savings/global-savings-card'
import { Button } from '#/components/ui/button'
import { ListPagination } from '#/components/ui/list-pagination'
import { useFamilySavingsLedger } from '#/hooks/api/use-savings'
import { useFamilies, useFamilyTotalSavings } from '#/hooks/api/use-families'
import { useScope } from '#/hooks/use-scope'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface SavingsSearch {
  scope?: string
}

const LEDGER_PAGE_SIZE = 20

export const Route = createFileRoute('/_authenticated/savings/$familyId')({
  validateSearch: (search: Record<string, unknown>): SavingsSearch => {
    return {
      scope: typeof search.scope === 'string' ? search.scope : undefined,
    }
  },
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: SavingsPage,
})

function SavingsPage() {
  const { familyId } = Route.useParams()
  const navigate = useNavigate()
  const { data: familiesData, isSuccess } = useFamilies()
  const { scope } = useScope()
  const [ledgerPage, setLedgerPage] = useState(1)

  const {
    data: familyLedger,
    isLoading: ledgerLoading,
    isError: ledgerError,
    refetch: refetchLedger,
  } = useFamilySavingsLedger(familyId, ledgerPage, LEDGER_PAGE_SIZE, scope.kind === 'family')

  const {
    data: familySavings,
    isError: savingsError,
    refetch: refetchSavings,
  } = useFamilyTotalSavings(familyId)
  const family = familiesData?.items.find((f) => f.id === familyId)

  useEffect(() => {
    if (familyId) localStorage.setItem('lastFamilyId', familyId)
  }, [familyId])

  useEffect(() => {
    if (!isSuccess || !familiesData) return
    const allowed = familiesData.items.some((f) => f.id === familyId)
    if (!allowed) navigate({ to: '/families' })
  }, [isSuccess, familiesData, familyId, navigate])

  useEffect(() => {
    setLedgerPage(1)
  }, [familyId, scope.kind])

  const money = useLedgerMoney(family?.currency)
  const format = (value: number, compact?: boolean) => money.format(value, { compact })

  const ledgerTotal = familyLedger?.total ?? 0
  const rawPages =
    familyLedger?.totalPages ??
    (familyLedger as { total_pages?: number } | undefined)?.total_pages ??
    Math.ceil(ledgerTotal / LEDGER_PAGE_SIZE)
  const ledgerTotalPages = Math.max(1, rawPages || 1)

  const ledgerItems = familyLedger?.items ?? []

  return (
    <AppShell familyId={familyId}>
      <PageHeader
        title="Savings"
        description={
          scope.kind === 'family'
            ? 'The household pool and every movement that changed it.'
            : 'Your personal pool. The household ledger is in the family view.'
        }
      />

      <div className="space-y-6 sm:space-y-8">
        {scope.kind === 'personal' && <GlobalSavingsCard />}

        {scope.kind === 'family' &&
          (familySavings ? (
            <BalancePanel
              label="Household balance"
              balance={
                familySavings.totalSavings == null ? (
                  <p className="mt-1 font-medium">No balance has been set for this household.</p>
                ) : (
                  <BalanceFigure>{format(familySavings.totalSavings)}</BalanceFigure>
                )
              }
              note="The starting amount is set when the household is created. After that the balance moves only with recorded income and expenses."
              asideLabel="Currency"
              aside={family?.currency ?? 'USD'}
            />
          ) : savingsError ? (
            <ErrorState
              title="The household balance could not be loaded"
              onRetry={() => void refetchSavings()}
            />
          ) : (
            // No figure until the real one arrives, so a zero is never shown in its place.
            <BalancePanelSkeleton />
          ))}

        <Section title="Ledger" description="Money in and out of the pool, newest first.">
          {scope.kind === 'personal' && (
            <EmptyState
              title="The household ledger is in the family view"
              action={
                <Button variant="outline" asChild>
                  <Link to="/personal/savings">Open your personal ledger</Link>
                </Button>
              }
            >
              You are looking at your personal pool. Its movements are listed on your personal
              savings screen.
            </EmptyState>
          )}
          {ledgerLoading && <SkeletonRows rows={8} />}
          {ledgerError && (
            <ErrorState
              title="The ledger could not be loaded"
              onRetry={() => void refetchLedger()}
            />
          )}
          {familyLedger && ledgerItems.length === 0 && (
            <EmptyState
              title="No movements yet"
              action={
                <Button variant="outline" asChild>
                  <Link to="/income/$familyId" params={{ familyId }} search={{ scope: 'family' }}>
                    Add income
                  </Link>
                </Button>
              }
            >
              Income and expenses are listed here as they are recorded.
            </EmptyState>
          )}
          {familyLedger && ledgerItems.length > 0 && (
            <LedgerTable items={ledgerItems} currency={family?.currency} />
          )}
          <ListPagination
            page={ledgerPage}
            totalPages={ledgerTotalPages}
            total={ledgerTotal}
            pageSize={LEDGER_PAGE_SIZE}
            onPageChange={setLedgerPage}
          />
        </Section>
      </div>
    </AppShell>
  )
}
