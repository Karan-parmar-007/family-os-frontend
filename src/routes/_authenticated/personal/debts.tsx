import { createFileRoute } from '@tanstack/react-router'
import { AppShell } from '#/components/layout/app-shell'
import { DebtsWorkspace } from '#/components/debt/debts-workspace'

export const Route = createFileRoute('/_authenticated/personal/debts')({
  component: PersonalDebtsPage,
})

function PersonalDebtsPage() {
  return (
    <AppShell>
      <DebtsWorkspace familyId="" scope={{ kind: 'personal' }} />
    </AppShell>
  )
}
