import { Link, useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"
import { AppShell } from "#/components/layout/app-shell"
import { EmptyState, SkeletonBlock } from "#/components/app/states"
import { Button } from "#/components/ui/button"
import { usePersonalFamilyId } from "#/hooks/use-personal-family-id"
import { setStoredWorkspace } from "#/lib/app-context"

type PersonalFeature =
  | "dashboard"
  | "savings"
  | "insurance"
  | "assets"
  | "upcoming"
  | "vault"

const FEATURE_HREF: Record<PersonalFeature, (familyId: string) => string> = {
  dashboard: (id) => `/dashboard/${id}?scope=personal`,
  savings: (id) => `/savings/${id}?scope=personal`,
  insurance: (id) => `/insurance/${id}?scope=personal`,
  assets: (id) => `/assets/${id}?scope=personal`,
  upcoming: (id) => `/upcoming/${id}?scope=personal`,
  vault: (id) => `/vault/${id}?scope=personal`,
}

/** Thin personal entry: lock workspace to personal and open the shared page with scope=personal. */
export function PersonalFeatureRedirect({ feature }: { feature: PersonalFeature }) {
  const familyId = usePersonalFamilyId()
  const navigate = useNavigate()

  useEffect(() => {
    setStoredWorkspace("personal")
  }, [])

  useEffect(() => {
    if (!familyId) return
    const href = FEATURE_HREF[feature](familyId)
    // Use TanStack Router navigation instead of raw window.history.replaceState
    navigate({ to: href as any, replace: true })
  }, [familyId, feature, navigate])

  if (!familyId) {
    return (
      <AppShell>
        <EmptyState
          title="Join a family first"
          className="mx-auto max-w-md"
          action={
            <Button asChild>
              <Link to="/families">Go to families</Link>
            </Button>
          }
        >
          Personal features use your household for categories and context. Create or join a family,
          then come back here.
        </EmptyState>
      </AppShell>
    )
  }

  // The next screen draws its own header; hold its shape for the moment the redirect takes.
  return (
    <AppShell familyId={familyId}>
      <SkeletonBlock className="mb-8 h-9 w-56" />
      <p role="status" className="sr-only">
        Opening personal {feature.replace("-", " ")}
      </p>
      <SkeletonBlock className="h-24 w-full" />
    </AppShell>
  )
}
