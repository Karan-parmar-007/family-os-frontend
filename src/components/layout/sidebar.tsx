import { Link } from '@tanstack/react-router'
import { ShieldIcon } from 'lucide-react'
import { Logo } from '#/components/brand/logo'
import { cn } from '#/lib/utils'
import { familyNavSections, personalNavSections } from './nav-config'
import type { NavItem } from './nav-config'
import { navTarget, useNavActive } from './nav-active'
import { useAppWorkspace } from '#/hooks/use-app-workspace'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { setStoredWorkspace } from '#/lib/app-context'

const adminItem: NavItem = {
  label: 'Admin',
  icon: ShieldIcon,
  getTo: () => '/admin',
  activePathPrefix: '/admin',
}

export function NavLink({
  item,
  familyId,
  onNavigate,
}: {
  item: NavItem
  familyId?: string
  onNavigate?: () => void
}) {
  const Icon = item.icon
  const isActive = useNavActive(item, familyId)
  const target = navTarget(item, familyId)

  return (
    <Link
      // Targets are built from the active family id, so they are plain paths.
      to={target.to as never}
      search={target.search as never}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex min-h-10 items-center gap-3 rounded-[8px] px-3 py-2 text-sm no-underline transition-colors duration-150',
        isActive
          ? 'bg-cotton font-semibold text-foreground shadow-card'
          : 'font-medium text-muted-foreground hover:bg-paper-3 hover:text-foreground',
      )}
    >
      <Icon className={cn('size-[1.1rem] shrink-0', isActive && 'text-brand')} aria-hidden />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

export function WorkspaceSwitcher({
  workspace,
  onChange,
}: {
  workspace: 'family' | 'personal'
  onChange: (w: 'family' | 'personal') => void
}) {
  return (
    <div
      role="group"
      aria-label="Workspace"
      className="grid grid-cols-2 gap-1 rounded-[8px] bg-paper-3 p-1"
    >
      {(['personal', 'family'] as const).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={workspace === key}
          onClick={() => onChange(key)}
          className={cn(
            'min-h-9 rounded-[6px] px-2 text-sm font-medium capitalize transition-colors duration-150',
            workspace === key
              ? 'bg-cotton text-foreground shadow-card'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {key}
        </button>
      ))}
    </div>
  )
}

export function SidebarContent({
  familyId: propsFamilyId,
  onNavigate,
}: {
  familyId?: string
  onNavigate?: () => void
}) {
  const { workspace, setWorkspace } = useAppWorkspace()
  const { data: user } = useCurrentUser()
  const resolvedFamilyId =
    propsFamilyId ||
    (typeof window !== 'undefined'
      ? (localStorage.getItem('lastFamilyId') ?? undefined)
      : undefined)

  const sections = workspace === 'personal' ? personalNavSections : familyNavSections

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-4 px-4 pb-3 pt-4">
        <Link
          to={workspace === 'personal' ? '/personal/dashboard' : '/families'}
          onClick={onNavigate}
          className="inline-flex rounded-[8px] no-underline"
          aria-label="Family OS home"
        >
          <Logo />
        </Link>
        <WorkspaceSwitcher
          workspace={workspace}
          onChange={(next) => {
            setStoredWorkspace(next)
            setWorkspace(next)
            onNavigate?.()
          }}
        />
      </div>

      <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-1">
        {sections.map((section) => (
          <div key={section.heading}>
            <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">
              {section.heading}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.routeKey ?? item.label}>
                  <NavLink item={item} familyId={resolvedFamilyId} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {user?.is_super_admin && (
          <div>
            <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">Platform</p>
            <ul className="space-y-0.5">
              <li>
                <NavLink item={adminItem} onNavigate={onNavigate} />
              </li>
            </ul>
          </div>
        )}
      </nav>
    </div>
  )
}
