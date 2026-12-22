import { createFileRoute, Link } from '@tanstack/react-router'
import { Logo } from '#/components/brand/logo'
import { Button } from '#/components/ui/button'
import { useSession } from '#/hooks/api/use-session'
import { redirectIfAuthenticated } from '#/lib/auth/guards'

export const Route = createFileRoute('/')({
  // Someone already signed in came here to use the app, not to read about it.
  beforeLoad: redirectIfAuthenticated,
  component: LandingPage,
})

/** Holds the buttons' space while the session resolves, so nothing jumps. */
function ActionsPlaceholder({ className }: { className: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />
}

function LandingPage() {
  const { data: session, isPending: sessionPending } = useSession()

  const isAuthenticated = Boolean(session?.authenticated)
  const appDestination =
    session?.authenticated && session.profile === null ? '/setup' : '/personal/dashboard'
  const appLabel =
    session?.authenticated && session.profile === null ? 'Finish setup' : 'Open your dashboard'

  const actions = (size: 'default' | 'lg') =>
    sessionPending ? (
      <ActionsPlaceholder className={size === 'lg' ? 'h-10 w-56' : 'h-9 w-40'} />
    ) : isAuthenticated ? (
      <Button size={size} asChild>
        <Link to={appDestination}>{appLabel}</Link>
      </Button>
    ) : (
      <>
        <Button size={size} asChild>
          <Link to="/signup">Get started</Link>
        </Button>
        <Button size={size} variant="outline" asChild>
          <Link to="/login">Sign in</Link>
        </Button>
      </>
    )

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            {sessionPending ? (
              <ActionsPlaceholder className="h-9 w-24" />
            ) : isAuthenticated ? (
              <Button asChild>
                <Link to={appDestination}>{appLabel}</Link>
              </Button>
            ) : (
              <Button variant="outline" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero: the claim, one sentence, the actions, and the product itself. */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <h1 className="max-w-[14ch] break-words text-[2.5rem] leading-[1.02] sm:text-[3.25rem] lg:text-[3.75rem]">
              Family and personal money, never mixed.
            </h1>
            <p className="mt-5 max-w-[44ch] text-lg text-muted-foreground">
              Savings, income, expenses, debts and insurance for your household, in one place.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">{actions('lg')}</div>
          </div>
          <div className="min-w-0 overflow-hidden rounded-[12px] border border-border bg-card shadow-xl">
            <img
              src="/landing/dashboard-desktop.webp"
              alt="The Family OS dashboard: the balance, this month against last, six months of income and expenses, and spending by category."
              width={1440}
              height={900}
              className="block h-auto w-full"
              fetchPriority="high"
            />
          </div>
        </section>

        {/* Two workspaces */}
        <section className="border-y border-border bg-paper-2">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16 lg:py-24">
            <div className="mx-auto w-full max-w-[17rem] overflow-hidden rounded-[24px] border border-border bg-card shadow-xl">
              <img
                src="/landing/dashboard-phone.webp"
                alt="The same dashboard on a phone, with the tab bar for Home, Income, Expenses and Debts."
                width={390}
                height={844}
                loading="lazy"
                className="block h-auto w-full"
              />
            </div>
            <div className="min-w-0">
              <h2 className="max-w-[18ch] text-[2rem] leading-[1.08] sm:text-[2.5rem]">
                Two workspaces, one switch.
              </h2>
              <dl className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <dt className="text-lg font-semibold">Family</dt>
                  <dd className="mt-2 text-muted-foreground">
                    A shared pool everyone in the household can see: what came in, what went out,
                    and who may edit what.
                  </dd>
                </div>
                <div>
                  <dt className="text-lg font-semibold">Personal</dt>
                  <dd className="mt-2 text-muted-foreground">
                    Your own savings and debts. Nothing here shows up in the family's
                    numbers.
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* The ledger */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-24">
          <div className="min-w-0">
            <h2 className="max-w-[16ch] text-[2rem] leading-[1.08] sm:text-[2.5rem]">
              Every balance has a ledger behind it.
            </h2>
            <p className="mt-5 max-w-[46ch] text-muted-foreground">
              Savings only move through recorded income and expenses. Nobody
              edits the total by hand, so the number on the dashboard is the number you hold.
            </p>
          </div>
          <div className="min-w-0 overflow-hidden rounded-[12px] border border-border bg-card shadow-xl">
            <img
              src="/landing/ledger-desktop.webp"
              alt="The expenses screen: recurring payments above a dated log of every entry with its category and amount."
              width={1440}
              height={900}
              loading="lazy"
              className="block h-auto w-full"
            />
          </div>
        </section>

        {/* Schedule and vault: two plain facts. */}
        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-16 lg:py-24">
            <div>
              <h2 className="text-2xl leading-tight">Bills post themselves.</h2>
              <p className="mt-3 max-w-[44ch] text-muted-foreground">
                Recurring income, expenses and insurance premiums are applied at 18:00 in your
                family's timezone on the day they are due.
              </p>
            </div>
            <div>
              <h2 className="text-2xl leading-tight">Papers stay locked.</h2>
              <p className="mt-3 max-w-[44ch] text-muted-foreground">
                Policy documents and account details sit in an encrypted vault behind a PIN of
                their own.
              </p>
            </div>
          </div>
        </section>

        {/* Closing action */}
        <section className="border-t border-border bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between lg:py-20">
            <h2 className="max-w-[20ch] text-[2rem] leading-[1.08] text-primary-foreground sm:text-[2.5rem]">
              Start with what you hold today.
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              {sessionPending ? (
                <ActionsPlaceholder className="h-10 w-40 opacity-30" />
              ) : isAuthenticated ? (
                <Button size="lg" variant="outline" asChild>
                  <Link to={appDestination}>{appLabel}</Link>
                </Button>
              ) : (
                <Button size="lg" variant="outline" asChild>
                  <Link to="/signup">Get started</Link>
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <Logo />
          <p>Sign-in is handled by your karanparmar.in account.</p>
        </div>
      </footer>
    </div>
  )
}
