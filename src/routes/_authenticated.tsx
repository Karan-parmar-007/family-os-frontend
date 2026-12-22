import { createFileRoute, Outlet } from '@tanstack/react-router'
import { requireAuth } from '#/lib/auth/guards'
import { AppLoading } from '#/components/layout/app-loading'
import { AssistantProvider } from '#/components/assistant/assistant-store'

export const Route = createFileRoute('/_authenticated')({
  // Every signed-in screen is built from the visitor's own data, which only
  // the browser can fetch (the session cookie lives there). Rendering these
  // on the server produced markup the browser then threw away (hydration
  // mismatches on nearly every page), so they render in the browser only.
  ssr: false,
  beforeLoad: requireAuth,
  pendingComponent: AppLoading,
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  return (
    <AssistantProvider>
      <Outlet />
    </AssistantProvider>
  )
}
