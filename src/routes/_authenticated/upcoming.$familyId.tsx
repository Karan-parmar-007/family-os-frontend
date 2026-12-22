import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { CalendarClockIcon } from 'lucide-react'
import { CronRunButton } from '#/components/common/cron-run-button'
import { AppShell } from '#/components/layout/app-shell'
import { UpcomingGroups, UpcomingTotals } from '#/components/common/upcoming-list'
import { PageHeader } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows, SkeletonStats } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { PageBar } from '#/components/ui/list-pagination'
import { usePagination } from '#/lib/api/pagination'
import { useUpcoming } from '#/hooks/api/use-upcoming'
import { useScope } from '#/hooks/use-scope'
import { ApiError, fundingApi, type UpcomingItem } from '#/lib/api'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '#/lib/query/keys'
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface Search {
  scope?: string
}

const HORIZONS = [30, 90, 180, 365] as const

export const Route = createFileRoute('/_authenticated/upcoming/$familyId')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    scope: typeof search.scope === 'string' ? search.scope : undefined,
  }),
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: UpcomingPage,
})

function UpcomingPage() {
  const { familyId } = Route.useParams()
  const { scope } = useScope()

  const [horizon, setHorizon] = useState<number>(90)
  const paging = usePagination(horizon)
  const { data, isLoading, isError, refetch } = useUpcoming(
    familyId,
    scope,
    horizon,
    paging.page,
    paging.pageSize,
  )
  // The "pending confirmations" list that used to sit below read
  // /families/{id}/jobs/mine. The backend does not serve the scheduled-jobs
  // routes, so that request failed on every load and the list could never
  // hold a row. It is gone until those routes exist.
  const qc = useQueryClient()
  const [editTarget, setEditTarget] = useState<UpcomingItem | null>(null)
  const [editDate, setEditDate] = useState('')
  const [editMode, setEditMode] = useState<'ONE_TIME' | 'PERMANENT'>('ONE_TIME')

  const reschedule = useMutation({
    mutationFn: async () => {
      if (!editTarget?.jobId) throw new Error('No job to reschedule')
      const body = {
        newDate: new Date(editDate).toISOString(),
        mode: editMode,
      }
      if (editTarget.isPersonal) {
        return fundingApi.reschedulePersonalJob(editTarget.jobId, body)
      }
      return fundingApi.rescheduleFamilyJob(familyId, editTarget.jobId, body)
    },
    onSuccess: () => {
      toast.success('Date updated')
      setEditTarget(null)
      qc.invalidateQueries({ queryKey: queryKeys.upcoming(familyId) })
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : 'Reschedule failed'),
  })

  const openEdit = (item: UpcomingItem) => {
    setEditTarget(item)
    setEditDate(item.date.slice(0, 10))
    setEditMode(item.jobId ? 'ONE_TIME' : 'PERMANENT')
  }

  const items = data?.items ?? []

  return (
    <AppShell familyId={familyId}>
      <PageHeader
        title="Upcoming"
        description={
          scope.kind === 'personal'
            ? 'Your recurring income and payments, projected from their schedules.'
            : 'The household’s recurring income and payments, projected from their schedules.'
        }
        actions={<CronRunButton />}
      />

      <div className="space-y-6 sm:space-y-8">
        <div
          role="group"
          aria-label="Period to show"
          className="grid grid-cols-4 gap-1 rounded-[8px] border border-border bg-secondary p-1 sm:inline-grid"
        >
          {HORIZONS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={horizon === days}
              onClick={() => setHorizon(days)}
              className={
                horizon === days
                  ? 'min-h-9 rounded-[6px] bg-card px-3 text-sm font-medium text-foreground shadow-card pointer-coarse:min-h-11'
                  : 'min-h-9 rounded-[6px] px-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground pointer-coarse:min-h-11'
              }
            >
              {days} days
            </button>
          ))}
        </div>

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
        {data && data.total > 0 && <UpcomingTotals data={data} days={horizon} />}
        {data && items.length === 0 && (
          <EmptyState
            title={`Nothing scheduled in the next ${horizon} days`}
            action={
              <Button variant="outline" asChild>
                <Link to="/expenses/$familyId" params={{ familyId }} search={{ scope: scope.kind }}>
                  Open expenses
                </Link>
              </Button>
            }
          >
            Recurring income and payments, and insurance premiums, show up here once
            they are set up.
          </EmptyState>
        )}
        {data && items.length > 0 && (
          <div>
            <UpcomingGroups
              items={items}
              showPersonalTag
              rowActions={(item) => (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit date for ${item.name}`}
                  onClick={() => openEdit(item)}
                >
                  <CalendarClockIcon aria-hidden />
                </Button>
              )}
            />
            <PageBar state={paging} data={data} />
          </div>
        )}
      </div>

      {editTarget && (
        <Dialog open onOpenChange={(open) => !open && setEditTarget(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit date</DialogTitle>
              <DialogDescription>
                {editTarget.name}.{' '}
                {editTarget.jobId
                  ? 'Move only this occurrence, or this one and every later one.'
                  : 'This item has no scheduled occurrence to move yet. To change its dates, edit the recurring item itself.'}
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (editTarget.jobId) {
                  reschedule.mutate()
                } else {
                  toast.info('Edit the recurring item directly to change future dates.')
                }
              }}
            >
              <div className="min-w-0">
                <Label htmlFor="edit-date" className="mb-1.5">
                  New date
                </Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                />
              </div>
              {editTarget.jobId && (
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-sm font-medium">Apply to</legend>
                  <div className="grid gap-x-6 sm:grid-cols-2">
                    <label className="flex min-h-11 items-center gap-2.5 text-sm">
                      <input
                        type="radio"
                        name="edit-mode"
                        className="size-4 accent-foreground"
                        checked={editMode === 'ONE_TIME'}
                        onChange={() => setEditMode('ONE_TIME')}
                      />
                      Only this occurrence
                    </label>
                    <label className="flex min-h-11 items-center gap-2.5 text-sm">
                      <input
                        type="radio"
                        name="edit-mode"
                        className="size-4 accent-foreground"
                        checked={editMode === 'PERMANENT'}
                        onChange={() => setEditMode('PERMANENT')}
                      />
                      This and all future
                    </label>
                  </div>
                </fieldset>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={reschedule.isPending || !editTarget.jobId}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </AppShell>
  )
}
