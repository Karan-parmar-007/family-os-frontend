import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronRightIcon } from 'lucide-react'
import { CronRunButton } from '#/components/common/cron-run-button'
import { AdminLoadError } from '#/components/admin/admin-kit'
import { ListPanel } from '#/components/app/list'
import { Panel, Section } from '#/components/app/page'
import { Stat, StatRow } from '#/components/app/stat'
import { SkeletonStats } from '#/components/app/states'
import { useAdminCurrencies, useAdminFamilies, useAdminUsers } from '#/hooks/api/use-admin'

export const Route = createFileRoute('/_authenticated/admin/')({
  component: AdminHomePage,
})

function AdminHomePage() {
  const users = useAdminUsers()
  const families = useAdminFamilies()
  const currencies = useAdminCurrencies()

  const sections = [
    {
      to: '/admin/users' as const,
      label: 'Users',
      hint: 'Profiles, family caps, cascade delete',
      query: users,
    },
    {
      to: '/admin/families' as const,
      label: 'Families',
      hint: 'Households and cascade delete',
      query: families,
    },
    {
      to: '/admin/currencies' as const,
      label: 'Currencies',
      hint: 'Catalog and USD conversion rates',
      query: currencies,
    },
  ]

  const pending = sections.some((s) => s.query.isPending)
  const failed = sections.find((s) => s.query.isError)

  return (
    <div className="space-y-8 sm:space-y-10">
      {pending ? (
        <SkeletonStats count={3} />
      ) : failed && sections.every((s) => s.query.isError) ? (
        <AdminLoadError
          what="Platform totals"
          error={failed.query.error}
          onRetry={() => sections.forEach((s) => void s.query.refetch())}
        />
      ) : (
        <StatRow>
          {sections.map(({ label, query }) => (
            <Stat
              key={label}
              label={label}
              value={
                query.data ? (
                  query.data.total
                ) : (
                  <span className="text-base font-normal text-muted-foreground">Not loaded</span>
                )
              }
            />
          ))}
        </StatRow>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Section title="Scheduled jobs">
          <Panel>
            <p className="max-w-[62ch] text-sm text-muted-foreground">
              Recurring money rules apply at 18:00 in each scope&apos;s time
              zone. The API also runs them on startup and about every minute. Run them now to test
              a change straight away.
            </p>
            <div className="mt-4">
              <CronRunButton />
            </div>
          </Panel>
        </Section>

        <Section title="Manage">
          <ListPanel>
            {sections.map(({ to, label, hint }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex min-h-11 items-center gap-3 px-4 py-3 no-underline transition-colors duration-150 hover:bg-paper"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{hint}</span>
                  </span>
                  <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ListPanel>
        </Section>
      </div>
    </div>
  )
}
