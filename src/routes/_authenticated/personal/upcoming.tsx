import { createFileRoute, Link } from '@tanstack/react-router'
import { CronRunButton } from '#/components/common/cron-run-button'
import { UpcomingGroups, UpcomingTotals } from '#/components/common/upcoming-list'
import { AppShell } from '#/components/layout/app-shell'
import { PageHeader } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows, SkeletonStats } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { upcomingApi } from '#/lib/api/endpoints/upcoming'
import { useQuery } from '@tanstack/react-query'
import { PageBar } from '#/components/ui/list-pagination'
import { usePagination } from '#/lib/api/pagination'

export const Route = createFileRoute('/_authenticated/personal/upcoming')({
  component: PersonalUpcomingPage,
})

function PersonalUpcomingPage() {
  const paging = usePagination()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['personal', 'upcoming', 90, paging.page, paging.pageSize],
    queryFn: () => upcomingApi.listPersonal(90, paging.page, paging.pageSize),
    staleTime: 60_000,
  })
  const items = data?.items ?? []

  return (
    <AppShell>
      <PageHeader
        title="Upcoming"
        description="Recurring income and payments due in the next 90 days, in your timezone."
        actions={<CronRunButton />}
      />

      <div className="space-y-6 sm:space-y-8">
        {isLoading && (
          <>
            <SkeletonStats count={3} />
            <SkeletonRows rows={6} />
          </>
        )}
        {isError && (
          <ErrorState
            title="Upcoming items could not be loaded"
            onRetry={() => void refetch()}
          />
        )}
        {data && data.total > 0 && <UpcomingTotals data={data} days={90} />}
        {data && items.length === 0 && (
          <EmptyState
            title="Nothing due in the next 90 days"
            action={
              <Button variant="outline" asChild>
                <Link to="/personal/expenses">Open expenses</Link>
              </Button>
            }
          >
            Recurring income and payments, and insurance premiums, show up here once
            they are set up.
          </EmptyState>
        )}
        {data && items.length > 0 && (
          <div>
            <UpcomingGroups items={items} />
            <PageBar state={paging} data={data} />
          </div>
        )}
      </div>
    </AppShell>
  )
}
