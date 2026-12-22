import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { AdminLoadError, AdminSearch, ConfirmDialog, RowMenu } from '#/components/admin/admin-kit'
import { Field } from '#/components/app/field'
import { Panel } from '#/components/app/page'
import { EmptyState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { PageBar } from '#/components/ui/list-pagination'
import { useDebounced } from '#/hooks/use-debounced'
import { usePagination } from '#/lib/api/pagination'
import {
  useAdminDeleteUser,
  useAdminUpdateUserCap,
  useAdminUsers,
} from '#/hooks/api/use-admin'
import type { AdminUserSummary } from '#/lib/api/endpoints/admin'

export const Route = createFileRoute('/_authenticated/admin/users')({
  component: AdminUsersPage,
})

function FamilyChips({ user }: { user: AdminUserSummary }) {
  if (user.families.length === 0) return null
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {user.families.map((f) => (
        <span
          key={f.id}
          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] bg-secondary px-1.5 py-0.5 text-xs text-foreground"
        >
          <span className="truncate">{f.name}</span>
          {f.isFamilyManager && <span className="shrink-0 text-muted-foreground">head</span>}
        </span>
      ))}
    </span>
  )
}

function AdminUsersPage() {
  const [q, setQ] = useState('')
  const search = useDebounced(q.trim())
  const paging = usePagination(search)
  const { data, isLoading, isError, error, refetch } = useAdminUsers(
    paging.page,
    paging.pageSize,
    search,
  )
  const updateCap = useAdminUpdateUserCap()
  const deleteUser = useAdminDeleteUser()

  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [editingCap, setEditingCap] = useState<number>(2)
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null)

  const handleSaveCap = async (userId: string) => {
    try {
      await updateCap.mutateAsync({ userId, cap: editingCap })
      toast.success('Family membership cap updated')
      setEditingUserId(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update cap')
    }
  }

  // Asked first in the confirmation dialog below.
  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteUser.mutateAsync(userId)
      toast.success('User deleted successfully')
      setDeleting(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete user')
    }
  }

  const editingUser = data?.items.find((u) => u.id === editingUserId)

  return (
    <div>
      <div className="mb-3">
        <AdminSearch value={q} onChange={setQ} label="Search name or email" />
      </div>

      {isLoading ? (
        <SkeletonRows rows={6} />
      ) : isError ? (
        <AdminLoadError what="Users" error={error} onRetry={() => void refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={search ? 'No users match' : 'No users yet'}
          action={
            search ? (
              <Button variant="outline" onClick={() => setQ('')}>
                Clear search
              </Button>
            ) : undefined
          }
        >
          {search
            ? `Nobody's name or email contains "${search}".`
            : 'People appear here once they sign in and finish setting up their profile.'}
        </EmptyState>
      ) : (
        <Panel padded={false}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col" className="max-lg:hidden">Currency and time zone</th>
                  <th scope="col" className="max-sm:hidden">Families</th>
                  <th scope="col" className="num">Family cap</th>
                  <th scope="col" className="relative w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id}>
                    <td className="w-full max-w-0 sm:max-w-[18rem]">
                      <span className="block truncate font-medium">{u.displayName}</span>
                      <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                      <span className="block truncate text-xs text-muted-foreground lg:hidden">
                        {u.personalCurrency}, {u.timezone}
                      </span>
                      <span className="sm:hidden">
                        <FamilyChips user={u} />
                      </span>
                    </td>
                    <td className="whitespace-nowrap max-lg:hidden">
                      {u.personalCurrency}
                      <span className="block text-xs text-muted-foreground">{u.timezone}</span>
                    </td>
                    <td className="max-sm:hidden">
                      <div className="w-[12rem] lg:w-[16rem]">
                        <span className="text-sm">
                          {u.familyCount === 0
                            ? 'None'
                            : `${u.familyCount} ${u.familyCount === 1 ? 'family' : 'families'}`}
                        </span>
                        <FamilyChips user={u} />
                      </div>
                    </td>
                    <td className="num">
                      <span className="fig">
                        {u.familyCount} of {u.maxFamilyMemberships}
                      </span>
                    </td>
                    <td className="text-right">
                      <RowMenu
                        label={`Actions for ${u.displayName}`}
                        actions={[
                          {
                            label: 'Edit family cap',
                            onSelect: () => {
                              setEditingUserId(u.id)
                              setEditingCap(u.maxFamilyMemberships)
                            },
                          },
                          {
                            label: 'Delete user',
                            destructive: true,
                            onSelect: () => setDeleting({ id: u.id, name: u.displayName }),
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

      {editingUserId && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Family membership cap"
            description={editingUser ? `How many families ${editingUser.displayName} may belong to.` : undefined}
            onClose={() => setEditingUserId(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setEditingUserId(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="admin-cap-form"
                  disabled={updateCap.isPending}
                >
                  {updateCap.isPending ? 'Saving…' : 'Save cap'}
                </Button>
              </>
            }
          >
            <form
              id="admin-cap-form"
              onSubmit={(e) => {
                e.preventDefault()
                void handleSaveCap(editingUserId)
              }}
            >
              <Field
                label="Maximum families"
                help={editingUser ? `Currently in ${editingUser.familyCount}. Between 1 and 50.` : 'Between 1 and 50.'}
              >
                {({ id, describedBy }) => (
                  <Input
                    id={id}
                    aria-describedby={describedBy}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="50"
                    value={editingCap}
                    onChange={(e) => setEditingCap(parseInt(e.target.value) || 1)}
                    className="fig sm:max-w-32"
                  />
                )}
              </Field>
            </form>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete user"
          pending={deleteUser.isPending}
          onConfirm={() => void handleDeleteUser(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          This permanently wipes their personal Family OS data. It cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}
