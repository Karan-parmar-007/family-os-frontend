import { useLocation } from '@tanstack/react-router'
import type { NavItem } from './nav-config'

/**
 * The link target for a nav item, as the router wants it: the path, and the
 * query as an object (a "?scope=…" left inside the path would be escaped).
 */
export function navTarget(
  item: NavItem,
  familyId?: string,
): { to: string; search: Record<string, string> | undefined } {
  const [to, query] = item.getTo(familyId).split('?')
  const search: Record<string, string> = {
    ...(query ? Object.fromEntries(new URLSearchParams(query)) : {}),
    ...(item.search ?? {}),
  }
  return { to, search: Object.keys(search).length ? search : undefined }
}

/** Whether a nav item is the screen currently open (path and workspace both match). */
export function useNavActive(item: NavItem, familyId?: string): boolean {
  const location = useLocation()
  const to = item.getTo(familyId).split('?')[0]
  const path = location.pathname

  // With no family chosen yet, family items fall back to another screen
  // (/families). That fallback is not where the item lives, so it must not
  // light the item up; only the item's own path prefix counts then.
  const isFallback = Boolean(item.activePathPrefix && !to.startsWith(item.activePathPrefix))
  const pathMatches =
    (!isFallback && (path === to || path.startsWith(`${to}/`))) ||
    (item.activePathPrefix
      ? path === item.activePathPrefix || path.startsWith(`${item.activePathPrefix}/`)
      : false)
  if (!pathMatches) return false

  const search = location.search as Record<string, unknown>
  const scopeParam =
    (typeof search.scope === 'string' && search.scope) ||
    (search.view === 'personal' ? 'personal' : '') ||
    (path.startsWith('/personal') ? 'personal' : 'family')

  const itemScope = item.activeScope ?? item.search?.scope
  return (
    itemScope === undefined ||
    scopeParam === itemScope ||
    (itemScope === 'personal' && path.startsWith('/personal'))
  )
}
