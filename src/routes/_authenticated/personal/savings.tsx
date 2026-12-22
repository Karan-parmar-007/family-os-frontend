import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppShell } from '#/components/layout/app-shell'
import { PageHeader, Section } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { LedgerTable } from '#/components/savings/ledger-table'
import { GlobalSavingsCard } from '#/components/savings/global-savings-card'
import { Button } from '#/components/ui/button'
import { ListPagination } from '#/components/ui/list-pagination'
import { usePersonalSavingsLedger } from '#/hooks/api/use-savings'
import type { SavingsLedgerEntry } from '#/lib/api'

const LEDGER_PAGE_SIZE = 20

export const Route = createFileRoute('/_authenticated/personal/savings')({
  component: PersonalSavingsPage,
})

function PersonalSavingsPage() {
  const [ledgerPage, setLedgerPage] = useState(1)
  const {
    data: ledger,
    isLoading,
    isError,
    refetch,
  } = usePersonalSavingsLedger(ledgerPage, LEDGER_PAGE_SIZE, true)
  const items = (ledger?.items ?? []) as SavingsLedgerEntry[]
  const ledgerTotal = ledger?.total ?? 0
  const rawPages =
    ledger?.totalPages ??
    (ledger as { total_pages?: number } | undefined)?.total_pages ??
    Math.ceil(ledgerTotal / LEDGER_PAGE_SIZE)
  const ledgerTotalPages = Math.max(1, rawPages || 1)

  return (
    <AppShell>
      <PageHeader
        title="Savings"
        description="Your personal pool and every movement that changed it."
      />

      <div className="space-y-6 sm:space-y-8">
        <GlobalSavingsCard />

        <Section title="Ledger" description="Money in and out of your pool, newest first.">
          {isLoading && <SkeletonRows rows={8} />}
          {isError && (
            <ErrorState title="The ledger could not be loaded" onRetry={() => void refetch()} />
          )}
          {ledger && items.length === 0 && (
            <EmptyState
              title="No movements yet"
              action={
                <Button variant="outline" asChild>
                  <Link to="/personal/income">Add income</Link>
                </Button>
              }
            >
              Income and expenses are listed here as they are recorded.
            </EmptyState>
          )}
          {ledger && items.length > 0 && <LedgerTable items={items} />}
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
