import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { AdminLoadError, ConfirmDialog, RowMenu } from '#/components/admin/admin-kit'
import { Field } from '#/components/app/field'
import { Panel } from '#/components/app/page'
import { EmptyState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { PageBar } from '#/components/ui/list-pagination'
import { usePagination } from '#/lib/api/pagination'
import { cn } from '#/lib/utils'
import {
  useAdminCreateCurrency,
  useAdminCurrencies,
  useAdminDeleteCurrency,
  useAdminUpdateCurrency,
} from '#/hooks/api/use-admin'

export const Route = createFileRoute('/_authenticated/admin/currencies')({
  component: AdminCurrenciesPage,
})

function AdminCurrenciesPage() {
  const paging = usePagination()
  const { data, isLoading, isError, error, refetch } = useAdminCurrencies(
    paging.page,
    paging.pageSize,
  )
  const createCurrency = useAdminCreateCurrency()
  const updateCurrency = useAdminUpdateCurrency()
  const deleteCurrency = useAdminDeleteCurrency()

  const [showAddModal, setShowAddModal] = useState(false)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [rateToUsd, setRateToUsd] = useState('1.0')

  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [editRate, setEditRate] = useState<string>('')
  const [deletingCode, setDeletingCode] = useState<string | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createCurrency.mutateAsync({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        symbol: symbol.trim(),
        rateToUsd: parseFloat(rateToUsd),
        isActive: true,
      })
      toast.success('Currency created successfully')
      setShowAddModal(false)
      setCode('')
      setName('')
      setSymbol('')
      setRateToUsd('1.0')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create currency')
    }
  }

  const handleSaveEdit = async (currencyCode: string) => {
    try {
      await updateCurrency.mutateAsync({
        code: currencyCode,
        body: { rateToUsd: parseFloat(editRate) },
      })
      toast.success('Currency rate updated')
      setEditingCode(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update currency')
    }
  }

  // Asked first in the confirmation dialog below.
  const handleDelete = async (currencyCode: string) => {
    try {
      await deleteCurrency.mutateAsync(currencyCode)
      toast.success(`Currency ${currencyCode} deleted`)
      setDeletingCode(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete currency')
    }
  }

  const editing = data?.items.find((c) => c.code === editingCode)

  return (
    <div>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <p className="min-w-0 max-w-[60ch] text-sm text-muted-foreground">
          Each rate is the value of one unit in US dollars (<span className="code">rate_to_usd</span>).
          USD is the base and stays at 1.
        </p>
        <Button className="shrink-0" onClick={() => setShowAddModal(true)}>
          Add currency
        </Button>
      </div>

      {isLoading ? (
        <SkeletonRows rows={6} />
      ) : isError ? (
        <AdminLoadError what="Currencies" error={error} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No currencies yet"
          action={<Button onClick={() => setShowAddModal(true)}>Add currency</Button>}
        >
          Add the currencies people can choose for their profile and their families.
        </EmptyState>
      ) : (
        <Panel padded={false}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">Currency</th>
                  <th scope="col" className="max-sm:hidden">Symbol</th>
                  <th scope="col" className="num">Rate to USD</th>
                  <th scope="col" className="max-sm:hidden">Status</th>
                  <th scope="col" className="relative w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c.code}>
                    <td className="w-full max-w-0 sm:max-w-[20rem]">
                      <span className="flex min-w-0 items-baseline gap-2">
                        <span className="code shrink-0 font-medium">{c.code}</span>
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground sm:hidden">
                        {c.symbol}, {c.isActive ? 'active' : 'inactive'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap max-sm:hidden">{c.symbol}</td>
                    <td className="num">
                      <span className="fig">{c.rateToUsd}</span>
                    </td>
                    <td className="whitespace-nowrap max-sm:hidden">
                      <span
                        className={cn(
                          'inline-flex whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-xs',
                          c.isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right">
                      {c.code !== 'USD' && (
                        <RowMenu
                          label={`Actions for ${c.code}`}
                          actions={[
                            {
                              label: 'Edit rate',
                              onSelect: () => {
                                setEditingCode(c.code)
                                setEditRate(String(c.rateToUsd))
                              },
                            },
                            {
                              label: 'Delete currency',
                              destructive: true,
                              onSelect: () => setDeletingCode(c.code),
                            },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <PageBar state={paging} data={data} />

      {showAddModal && (
        <FosModalOverlay>
          <FosModalPanel
            title="Add currency"
            description="It becomes available to every profile and family."
            onClose={() => setShowAddModal(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" form="admin-currency-form" disabled={createCurrency.isPending}>
                  {createCurrency.isPending ? 'Adding…' : 'Add currency'}
                </Button>
              </>
            }
          >
            <form id="admin-currency-form" onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <Field label="Code" help="Three letters, for example SEK.">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="text"
                    maxLength={3}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="SEK"
                    className="code"
                    autoCapitalize="characters"
                    required
                  />
                )}
              </Field>
              <Field label="Name">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Swedish krona"
                    required
                  />
                )}
              </Field>
              <Field label="Symbol">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    placeholder="kr"
                    required
                  />
                )}
              </Field>
              <Field label="Rate to USD" help="One unit of this currency in US dollars.">
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    value={rateToUsd}
                    onChange={(e) => setRateToUsd(e.target.value)}
                    placeholder="0.095"
                    className="fig"
                    required
                  />
                )}
              </Field>
            </form>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {editingCode && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title={`Rate for ${editingCode}`}
            description={editing ? editing.name : undefined}
            onClose={() => setEditingCode(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setEditingCode(null)}>
                  Cancel
                </Button>
                <Button type="submit" form="admin-rate-form" disabled={updateCurrency.isPending}>
                  {updateCurrency.isPending ? 'Saving…' : 'Save rate'}
                </Button>
              </>
            }
          >
            <form
              id="admin-rate-form"
              onSubmit={(e) => {
                e.preventDefault()
                void handleSaveEdit(editingCode)
              }}
            >
              <Field label="Rate to USD" help={`One ${editingCode} in US dollars.`}>
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={editRate}
                    onChange={(e) => setEditRate(e.target.value)}
                    className="fig sm:max-w-48"
                  />
                )}
              </Field>
            </form>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {deletingCode && (
        <ConfirmDialog
          title={`Delete ${deletingCode}?`}
          confirmLabel="Delete currency"
          pending={deleteCurrency.isPending}
          onConfirm={() => void handleDelete(deletingCode)}
          onClose={() => setDeletingCode(null)}
        >
          It is removed from the catalog and can no longer be chosen.
        </ConfirmDialog>
      )}
    </div>
  )
}
