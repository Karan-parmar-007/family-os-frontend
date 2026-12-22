import { Link } from '@tanstack/react-router'
import { MenuIcon } from 'lucide-react'
import { cn } from '#/lib/utils'
import { familyNavSections, personalNavSections } from './nav-config'
import type { NavItem } from './nav-config'
import { navTarget, useNavActive } from './nav-active'
import { useAppWorkspace } from '#/hooks/use-app-workspace'

const PERSONAL_KEYS = ['personal-dashboard', 'personal-income', 'personal-expenses', 'personal-debts']
const FAMILY_KEYS = ['dashboard', 'income', 'expenses', 'debts']
const SHORT_LABEL: Record<string, string> = { Dashboard: 'Home' }

function pick(sections: typeof familyNavSections, keys: string[]): NavItem[] {
  const all = sections.flatMap((section) => section.items)
  return keys
    .map((key) => all.find((item) => item.routeKey === key))
    .filter((item): item is NavItem => Boolean(item))
}

function Tab({ item, familyId }: { item: NavItem; familyId?: string }) {
  const Icon = item.icon
  const isActive = useNavActive(item, familyId)
  const target = navTarget(item, familyId)
  return (
    <Link
      to={target.to as never}
      search={target.search as never}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[8px] text-[0.6875rem] font-medium no-underline transition-colors duration-150',
        isActive ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      <span
        className={cn(
          'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150',
          isActive && 'bg-paper-3',
        )}
      >
        <Icon className={cn('size-5', isActive && 'text-brand')} aria-hidden />
      </span>
      <span className="truncate">{SHORT_LABEL[item.label] ?? item.label}</span>
    </Link>
  )
}

/** Phone navigation: the four screens used most, and the full menu. */
export function TabBar({
  familyId,
  menuOpen,
  onOpenMenu,
}: {
  familyId?: string
  menuOpen: boolean
  onOpenMenu: () => void
}) {
  const { workspace } = useAppWorkspace()
  const resolvedFamilyId =
    familyId ||
    (typeof window !== 'undefined'
      ? (localStorage.getItem('lastFamilyId') ?? undefined)
      : undefined)
  const items =
    workspace === 'personal'
      ? pick(personalNavSections, PERSONAL_KEYS)
      : pick(familyNavSections, FAMILY_KEYS)

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-cotton pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex h-[var(--shell-tabs)] max-w-xl items-stretch gap-1 px-2 py-1.5">
        {items.map((item) => (
          <Tab key={item.routeKey ?? item.label} item={item} familyId={resolvedFamilyId} />
        ))}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[8px] text-[0.6875rem] font-medium text-muted-foreground transition-colors duration-150"
        >
          <span className="flex h-7 w-12 items-center justify-center rounded-full">
            <MenuIcon className="size-5" aria-hidden />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
