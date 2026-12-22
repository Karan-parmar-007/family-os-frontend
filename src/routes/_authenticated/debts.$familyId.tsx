import { createFileRoute } from '@tanstack/react-router'
import { AppShell } from '#/components/layout/app-shell'
import { DebtsWorkspace } from '#/components/debt/debts-workspace'
import { useScope } from '#/hooks/use-scope'
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface Search {
  scope?: string
}

export const Route = createFileRoute('/_authenticated/debts/$familyId')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    scope: typeof search.scope === 'string' ? search.scope : undefined,
  }),
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: DebtsPage,
})

function DebtsPage() {
  const { familyId } = Route.useParams()
  const { scope } = useScope()

  return (
    <AppShell familyId={familyId}>
      <DebtsWorkspace familyId={familyId} scope={scope} />
    </AppShell>
  )
}
