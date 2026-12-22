import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/app/page'
import { AppShell } from '#/components/layout/app-shell'
import {
  MarkAllReadButton,
  NotificationCenter,
} from '#/components/notifications/notification-center'

export const Route = createFileRoute('/_authenticated/notifications')({
  component: NotificationsPage,
})

function NotificationsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        description="Confirm scheduled income, EMIs and other payments as they fall due. Newest first."
        actions={<MarkAllReadButton />}
      />
      <NotificationCenter />
    </AppShell>
  )
}
