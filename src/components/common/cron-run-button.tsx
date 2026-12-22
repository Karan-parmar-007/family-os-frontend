import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { ApiError, schedulerApi } from '#/lib/api'

export function CronRunButton() {
  const qc = useQueryClient()
  const run = useMutation({
    mutationFn: (force: boolean) => schedulerApi.runNow(force),
    onSuccess: (stats, force) => {
      toast.success(
        `${force ? 'Forced' : 'Due'} jobs ran: ${stats.moneyRulesApplied} money rules`,
      )
      void qc.invalidateQueries()
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : 'Could not run scheduled jobs'),
  })

  return (
    // Two buttons side by side; on a phone they share the row evenly.
    <div className="flex min-w-0 flex-wrap gap-2 max-sm:[&>*]:flex-1">
      <Button
        type="button"
        variant="ghost"
        disabled={run.isPending}
        onClick={() => run.mutate(true)}
      >
        Force all active rules
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={run.isPending}
        onClick={() => run.mutate(false)}
      >
        {run.isPending ? 'Running…' : 'Run due jobs now'}
      </Button>
    </div>
  )
}
