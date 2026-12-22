import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { AppShell } from '#/components/layout/app-shell'
import { LedgerHome } from '#/components/dashboard/ledger-home'
import { useFamilies, useFamilyTotalSavings } from '#/hooks/api/use-families'
import { useGlobalSavings } from '#/hooks/api/use-savings'
import { useScope } from '#/hooks/use-scope'
import { scopeToViewMode } from '#/lib/scope'
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface DashboardSearch {
  scope?: string
}

export const Route = createFileRoute('/_authenticated/dashboard/$familyId')({
  validateSearch: (search: Record<string, unknown>): DashboardSearch => {
    return {
      scope: typeof search.scope === 'string' ? search.scope : undefined,
    }
  },
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: DashboardPage,
})

function DashboardPage() {
  const { familyId } = Route.useParams()
  const navigate = useNavigate()
  const { data: familiesData, isSuccess } = useFamilies()
  const { scope } = useScope()
  const personal = scopeToViewMode(scope) === 'personal'
  const { data: familySavings } = useFamilyTotalSavings(
    personal ? '' : familyId,
  )
  const { data: personalSavings } = useGlobalSavings(personal)

  const family = familiesData?.items.find((f) => f.id === familyId)

  useEffect(() => {
    if (familyId) localStorage.setItem('lastFamilyId', familyId)
  }, [familyId])

  useEffect(() => {
    if (!isSuccess || !familiesData) return
    const allowed = familiesData.items.some((f) => f.id === familyId)
    if (!allowed) navigate({ to: '/families' })
  }, [isSuccess, familiesData, familyId, navigate])

  return (
    <AppShell familyId={familyId}>
      <LedgerHome
        scope={personal ? 'PERSONAL' : 'FAMILY'}
        familyId={personal ? undefined : familyId}
        title={personal ? 'Your money' : (family?.name ?? 'Household')}
        balance={
          personal ? personalSavings?.totalSavings : familySavings?.totalSavings
        }
        balanceMissing={
          !personal &&
          familySavings != null &&
          familySavings.totalSavings == null
        }
      />
    </AppShell>
  )
}
