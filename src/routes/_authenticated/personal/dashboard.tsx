import { createFileRoute } from '@tanstack/react-router'
import { AppShell } from '#/components/layout/app-shell'
import { LedgerHome } from '#/components/dashboard/ledger-home'
import { useGlobalSavings } from '#/hooks/api/use-savings'

export const Route = createFileRoute('/_authenticated/personal/dashboard')({
  component: PersonalDashboardPage,
})

function PersonalDashboardPage() {
  const { data: savings } = useGlobalSavings()

  return (
    <AppShell>
      <LedgerHome
        scope="PERSONAL"
        title="Your money"
        balance={savings?.totalSavings}
      />
    </AppShell>
  )
}
