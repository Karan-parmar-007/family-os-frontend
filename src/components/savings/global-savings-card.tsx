import { Panel } from '#/components/app/page'
import { ErrorState } from '#/components/app/states'
import { useGlobalSavings } from '#/hooks/api/use-savings'
import { useLedgerMoney } from '#/hooks/use-ledger-money'
import { BalanceFigure, BalancePanel, BalancePanelSkeleton } from './balance-panel'

export function GlobalSavingsCard() {
  const { data, isLoading, isError, refetch } = useGlobalSavings()
  const money = useLedgerMoney()

  if (isLoading) {
    return <BalancePanelSkeleton />
  }

  if (isError) {
    return (
      <ErrorState title="Your balance could not be loaded" onRetry={() => void refetch()} />
    )
  }

  if (!data) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">Personal savings are not available.</p>
      </Panel>
    )
  }

  const format = (value: number) => money.format(value)

  return (
    <BalancePanel
      label="Personal balance"
      balance={<BalanceFigure>{format(Number(data.totalSavings))}</BalanceFigure>}
      note="Moves with your income and expenses. It cannot be adjusted by hand."
      asideLabel="Starting amount"
      aside={format(Number(data.originAmount))}
    />
  )
}
