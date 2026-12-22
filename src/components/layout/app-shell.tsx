import { useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from '@tanstack/react-router'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { XIcon } from 'lucide-react'
import { LedgerCurrencyNote } from '#/components/app/ledger-currency-note'
import { AssistantPanel } from '#/components/assistant/assistant-panel'
import { useAssistant } from '#/components/assistant/assistant-store'
import { cn } from '#/lib/utils'
import { SidebarContent } from './sidebar'
import { TabBar } from './tab-bar'
import { Topbar } from './topbar'

/**
 * The frame every signed-in screen sits in.
 * Desktop: a fixed sidebar and a slim top bar. Phone: the top bar, a bottom
 * tab bar for the four most-used screens, and the full menu in a drawer.
 * Children are placed in the shared page column (`.app-page`).
 */
export function AppShell({
  children,
  familyId,
}: {
  children: ReactNode
  familyId?: string
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const assistant = useAssistant()
  const location = useLocation()
  const parts = location.pathname.split('/').filter(Boolean)
  const section = parts[0] === 'personal' ? parts[1] : parts[0]
  const showCurrencyNote = [
    'dashboard',
    'savings',
    'income',
    'expenses',
    'debts',
    'upcoming',
    'assets',
    'insurance',
  ].includes(section ?? '')

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-[8px] focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-border bg-desk lg:block">
        <SidebarContent familyId={familyId} />
      </aside>

      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-ink/40 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-[80] w-[min(19rem,88%)] border-r border-border bg-desk shadow-xl outline-none duration-200 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:slide-out-to-left motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:slide-in-from-left lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
            <SidebarContent familyId={familyId} onNavigate={() => setMenuOpen(false)} />
            <DialogPrimitive.Close
              className="absolute right-2 top-3 flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-paper-3 hover:text-foreground"
              aria-label="Close menu"
            >
              <XIcon className="size-5" aria-hidden />
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className={cn('lg:pl-60', assistant.open && 'lg:pr-[24rem]')}>
        <Topbar familyId={familyId} assistantOpen={assistant.open} onOpenAssistant={assistant.toggle} />
        <main id="main" className="pb-tabs">
          {/* Keyed by path so a new screen starts at its own top-level state. */}
          <div key={location.pathname} className="app-page">
            {showCurrencyNote && <LedgerCurrencyNote />}
            {children}
          </div>
        </main>
      </div>

      <TabBar familyId={familyId} menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
      <AssistantPanel familyId={familyId} />
    </div>
  )
}
