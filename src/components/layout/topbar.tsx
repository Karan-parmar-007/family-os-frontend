import { Link, useNavigate } from '@tanstack/react-router'
import { BellIcon, LogOutIcon, MessageCircleIcon, UserIcon, UsersIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { LogoMark } from '#/components/brand/logo'
import { useLogout } from '#/hooks/api/use-auth'
import { useFamilies } from '#/hooks/api/use-families'
import { useUnreadNotificationCount } from '#/hooks/api/use-notifications'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { useAppWorkspace } from '#/hooks/use-app-workspace'

function initialsOf(name?: string | null) {
  if (!name) return 'FO'
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function Topbar({
  familyId,
  assistantOpen,
  onOpenAssistant,
}: {
  familyId?: string
  assistantOpen: boolean
  onOpenAssistant: () => void
}) {
  const { data: user } = useCurrentUser()
  const { data: unread } = useUnreadNotificationCount()
  const { data: families } = useFamilies()
  const logout = useLogout()
  const navigate = useNavigate()
  const { workspace } = useAppWorkspace()

  const unreadCount = unread?.count ?? 0
  const family = familyId ? families?.items.find((item) => item.id === familyId) : undefined
  const context = workspace === 'personal' ? 'Personal' : (family?.name ?? 'Family')

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        toast.success('Signed out')
        navigate({ to: '/' })
      },
      onError: () => toast.error('Could not sign out'),
    })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto flex h-[var(--shell-bar)] max-w-[76rem] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to={workspace === 'personal' ? '/personal/dashboard' : '/families'}
          className="rounded-[8px] no-underline lg:hidden"
          aria-label="Family OS home"
        >
          <LogoMark className="size-8" />
        </Link>
        <p className="min-w-0 truncate text-sm font-medium text-foreground">{context}</p>

        <div className="ml-auto flex items-center gap-1">
          <Button
            id="assistant-toggle"
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2.5"
            aria-expanded={assistantOpen}
            aria-controls="assistant-panel"
            onClick={onOpenAssistant}
          >
            <MessageCircleIcon className="size-[1.1rem]" aria-hidden />
            <span>Ask</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="relative text-muted-foreground hover:text-foreground"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            asChild
          >
            <Link to="/notifications">
              <BellIcon className="size-[1.15rem]" aria-hidden />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.625rem] font-semibold leading-none text-primary-foreground ring-2 ring-background">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="ml-1 flex min-h-10 items-center gap-2 rounded-full p-1 transition-colors duration-150 hover:bg-secondary sm:rounded-[8px] sm:pr-2.5"
                aria-label="Account menu"
              >
                <Avatar className="size-8">
                  <AvatarFallback className="bg-paper-3 text-xs font-semibold text-foreground">
                    {initialsOf(user?.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:inline">
                  {user?.name ?? 'Account'}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="flex flex-col">
                <span className="truncate">{user?.name ?? 'Not signed in'}</span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {user?.email ?? ''}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => navigate({ to: '/profile' })}>
                <UserIcon className="size-4" />
                Profile and settings
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate({ to: '/families' })}>
                <UsersIcon className="size-4" />
                Families
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={handleLogout}
                disabled={logout.isPending}
              >
                <LogOutIcon className="size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
