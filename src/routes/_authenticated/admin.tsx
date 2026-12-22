import { createFileRoute, Outlet } from '@tanstack/react-router'
import { PageHeader } from '#/components/app/page'
import { AppShell } from '#/components/layout/app-shell'
import { AdminNav } from '#/components/admin/admin-nav'

export const Route = createFileRoute('/_authenticated/admin')({
  component: AdminLayout,
})

function AdminLayout() {
  return (
    <AppShell>
      <PageHeader
        title="Platform admin"
        description="Every user, household and currency on this Family OS server."
        className="mb-4 sm:mb-5"
      />
      <AdminNav />
      <Outlet />
    </AppShell>
  )
}
