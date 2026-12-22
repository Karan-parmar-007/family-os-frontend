import { Link, useRouterState } from '@tanstack/react-router'
import { cn } from '#/lib/utils'

const links = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/families', label: 'Families' },
  { to: '/admin/currencies', label: 'Currencies' },
] as const

/** The admin sections as a tab row. On a phone the row scrolls sideways inside itself. */
export function AdminNav() {
  const router = useRouterState()
  const currentPath = router.location.pathname

  return (
    <nav
      aria-label="Admin sections"
      className="no-scrollbar -mx-4 mb-6 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:mb-8 sm:px-0"
    >
      <ul className="flex min-w-max gap-1 sm:gap-2">
        {links.map(({ to, label }) => {
          const isActive =
            to === '/admin'
              ? currentPath === '/admin' || currentPath === '/admin/'
              : currentPath === to || currentPath.startsWith(`${to}/`)
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  '-mb-px flex h-11 items-center border-b-2 px-3 text-sm font-medium no-underline transition-colors duration-150',
                  isActive
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
