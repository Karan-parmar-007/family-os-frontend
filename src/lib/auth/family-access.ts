// lib/auth/family-access.ts
import { isRedirect, redirect } from '@tanstack/react-router'
import { familiesApi, isNetworkError } from '#/lib/api'
import { sso } from '#/lib/sso'

/**
 * Route guard for `/…/$familyId` screens: only members may open them.
 *
 * The guard runs on every navigation and on every link hover (preload). It
 * used to fetch the family list each time, so each click waited on a request
 * before the screen could change. The list of family ids is now remembered
 * for a minute; an id that is not in the remembered list is always re-checked
 * against the server before anyone is turned away, so a family created or
 * joined a moment ago opens at once. The API still enforces membership on
 * every call.
 */
const TTL_MS = 60_000

let known: { ids: Set<string>; at: number } | null = null
let inflight: Promise<Set<string>> | null = null

export function invalidateFamilyAccess(): void {
  known = null
}

if (typeof window !== 'undefined') {
  sso.onSessionChange(invalidateFamilyAccess)
}

function loadIds(): Promise<Set<string>> {
  if (!inflight) {
    inflight = familiesApi
      .list()
      .then(({ items }) => {
        const ids = new Set(items.map((family) => family.id))
        known = { ids, at: Date.now() }
        return ids
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export async function requireFamilyAccess(familyId: string): Promise<void> {
  if (typeof document === 'undefined') return
  if (known && Date.now() - known.at < TTL_MS && known.ids.has(familyId)) return
  try {
    const ids = await loadIds()
    if (!ids.has(familyId)) throw redirect({ to: '/families' })
  } catch (error) {
    if (isRedirect(error)) throw error
    const status =
      error && typeof error === 'object' && 'status' in error
        ? (error as { status: unknown }).status
        : null
    if (status === 401 || status === 403) throw redirect({ to: '/' })
    // API unreachable: let the screen render its own error state.
    if (isNetworkError(error)) return
    throw error
  }
}
