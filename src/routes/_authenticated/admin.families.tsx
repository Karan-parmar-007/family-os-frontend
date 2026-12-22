import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { AdminLoadError, AdminSearch, ConfirmDialog, RowMenu } from '#/components/admin/admin-kit'
import { Panel } from '#/components/app/page'
import { EmptyState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { PageBar } from '#/components/ui/list-pagination'
import { useDebounced } from '#/hooks/use-debounced'
import { usePagination } from '#/lib/api/pagination'
import { useAdminDeleteFamily, useAdminFamilies } from '#/hooks/api/use-admin'

export const Route = createFileRoute('/_authenticated/admin/families')({
  component: AdminFamiliesPage,
})

function createdOn(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function AdminFamiliesPage() {
  const [q, setQ] = useState('')
  const search = useDebounced(q.trim())
  const paging = usePagination(search)
  const { data, isLoading, isError, error, refetch } = useAdminFamilies(
    paging.page,
    paging.pageSize,
    search,
  )
  const deleteFamily = useAdminDeleteFamily()
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null)

  // Asked first in the confirmation dialog below.
  const handleDelete = async (id: string) => {
    try {
      await deleteFamily.mutateAsync(id)
      toast.success('Family deleted successfully')
      setDeleting(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete family')
    }
  }

  return (
    <div>
      <div className="mb-3">
        <AdminSearch value={q} onChange={setQ} label="Search families" />
      </div>

      {isLoading ? (
        <SkeletonRows rows={6} />
      ) : isError ? (
        <AdminLoadError what="Families" error={error} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={search ? 'No families match' : 'No families yet'}
          action={
            search ? (
              <Button variant="outline" onClick={() => setQ('')}>
                Clear search
              </Button>
            ) : undefined
          }
        >
          {search
            ? `No family name contains "${search}".`
            : 'Households appear here once someone creates one.'}
        </EmptyState>
      ) : (
        <Panel padded={false}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">Family</th>
                  <th scope="col" className="max-sm:hidden">Head</th>
                  <th scope="col" className="max-lg:hidden">Currency and time zone</th>
                  <th scope="col" className="num">Members</th>
                  <th scope="col" className="max-md:hidden">Created</th>
                  <th scope="col" className="relative w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((f) => (
                  <tr key={f.id}>
                    <td className="w-full max-w-0 sm:max-w-[20rem]">
                      <span className="block truncate font-medium">{f.name}</span>
                      <span className="block truncate text-xs text-muted-foreground sm:hidden">
                        {f.headName ? `Head: ${f.headName}` : 'No head'}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground lg:hidden">
                        {f.currency}, {f.timezone}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground md:hidden">
                        Created {createdOn(f.createdAt)}
                      </span>
                    </td>
                    <td className="max-sm:hidden">
                      {f.headName ? (
                        <span className="block max-w-[14rem] truncate">{f.headName}</span>
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap max-lg:hidden">
                      {f.currency}
                      <span className="block text-xs text-muted-foreground">{f.timezone}</span>
                    </td>
                    <td className="num">
                      <span className="fig">{f.memberCount}</span>
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground max-md:hidden">
                      {createdOn(f.createdAt)}
                    </td>
                    <td className="text-right">
                      <RowMenu
                        label={`Actions for ${f.name}`}
                        actions={[
                          {
                            label: 'Delete family',
                            destructive: true,
                            onSelect: () => setDeleting({ id: f.id, name: f.name }),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <PageBar state={paging} data={data} />

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete family"
          pending={deleteFamily.isPending}
          onConfirm={() => void handleDelete(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          This permanently deletes the family with all of its ledger entries, rules and
          memberships. It cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}
