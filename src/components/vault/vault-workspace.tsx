import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/app/page'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { PageBar } from '#/components/ui/list-pagination'
import { useCategories } from '#/hooks/api/use-categories'
import { useFamilyMembers } from '#/hooks/api/use-families'
import { useDebounced } from '#/hooks/use-debounced'
import { usePagination } from '#/lib/api/pagination'
import { VaultDocumentList } from './vault-document-list'
import { VaultFolderDialog } from './vault-folder-dialog'
import { VaultFolders } from './vault-folders'
import { VaultItemDialog } from './vault-item-dialog'
import { VaultLockScreen } from './vault-lock-screen'
import { VaultPasswordList } from './vault-password-list'
import { VaultPinDialog } from './vault-pin-dialog'
import { VaultToolbar } from './vault-toolbar'
import { useVaultFolders, useVaultItems, useVaultMutations, type VaultFolder, type VaultItem, type VaultKind, type VaultScope } from './vault-api'
import { useVaultToken } from './vault-token'

export function VaultWorkspace({ scope, familyId }: { scope: VaultScope; familyId?: string }) {
  const [token, setToken, clearToken] = useVaultToken(scope, familyId)
  const [kind, setKind] = useState<VaultKind>('PASSWORD')
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const [categoryId, setCategoryId] = useState('')
  const [person, setPerson] = useState('')
  const [folderId, setFolderId] = useState<string | null>(null)
  const paging = usePagination([scope, familyId, kind, q, categoryId, person, folderId], 100)
  const list = useVaultItems(
    {
      scope,
      familyId,
      kind,
      q: q || undefined,
      categoryId: categoryId && categoryId !== 'none' ? categoryId : undefined,
      folder: folderId ?? undefined,
      person: person || undefined,
      page: paging.page,
    },
    token,
  )
  const folders = useVaultFolders(scope, familyId)
  const categories = useCategories({
    scope,
    categoryType: kind === 'PASSWORD' ? 'VAULT_PASSWORD' : 'VAULT_DOCUMENT',
    familyId: scope === 'FAMILY' ? familyId : undefined,
    pageSize: 100,
  })
  const members = useFamilyMembers(familyId || '').data?.items ?? []
  const mutations = useVaultMutations(token)

  const [pinMode, setPinMode] = useState<'setup' | 'change' | 'reset' | null>(null)
  const [itemDialog, setItemDialog] = useState<{ kind: VaultKind; item?: VaultItem } | null>(null)
  const [folderDialog, setFolderDialog] = useState<VaultFolder | 'new' | null>(null)
  const [deleteFolder, setDeleteFolder] = useState<VaultFolder | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)

  const data = list.data
  const locked = Boolean(data?.pinConfigured && !data.isUnlocked && !token)
  const items = (data?.items ?? []).filter((item) => (categoryId === 'none' ? !item.categoryId : true))

  async function move(item: VaultItem, nextFolder: string | null) {
    try {
      await mutations.updateItem.mutateAsync({ id: item.id, body: { folderId: nextFolder } })
      const name = folders.data?.find((folder) => folder.id === nextFolder)?.name
      toast.success(name ? `Moved to ${name}` : 'Removed from the folder')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not move the item')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vault"
        description="Passwords and documents for this workspace."
        actions={
          <>
            {token && (
              <Button variant="ghost" onClick={clearToken}>
                Lock now
              </Button>
            )}
            {data?.canManagePin && data.pinConfigured && (
              <Button variant="outline" onClick={() => setPinMode('change')}>
                Change PIN
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button>Add</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setItemDialog({ kind: 'PASSWORD' })}>Password</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setItemDialog({ kind: 'FILE' })}>Document</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setFolderDialog('new')}>Folder</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {data && !data.pinConfigured && (
        <Button onClick={() => setPinMode('setup')}>Set a vault PIN</Button>
      )}

      {locked ? (
        <VaultLockScreen
          scope={scope}
          familyId={familyId}
          canManagePin={Boolean(data?.canManagePin)}
          onUnlocked={setToken}
          onForgot={() => setPinMode('reset')}
        />
      ) : (
        <>
          <div className="flex gap-2">
            <Button variant={kind === 'PASSWORD' ? 'default' : 'outline'} onClick={() => setKind('PASSWORD')}>
              Passwords {data?.passwordCount ?? ''}
            </Button>
            <Button variant={kind === 'FILE' ? 'default' : 'outline'} onClick={() => setKind('FILE')}>
              Documents {data?.documentCount ?? ''}
            </Button>
          </div>
          <VaultToolbar
            kind={kind}
            scope={scope}
            search={search}
            onSearch={setSearch}
            categoryId={categoryId}
            onCategory={setCategoryId}
            categories={categories.data?.items ?? []}
            person={person}
            onPerson={setPerson}
            members={members}
            onClear={() => {
              setSearch('')
              setCategoryId('')
              setPerson('')
              setFolderId(null)
            }}
          />
          <VaultFolders
            folders={folders.data ?? []}
            loading={folders.isPending}
            error={folders.isError ? (folders.error instanceof Error ? folders.error.message : 'Try again.') : null}
            onRetry={() => void folders.refetch()}
            kind={kind}
            scope={scope}
            selectedId={folderId}
            onSelect={setFolderId}
            onNew={() => setFolderDialog('new')}
            onEdit={(folder) => setFolderDialog(folder)}
            onDelete={setDeleteFolder}
            dragging={Boolean(dragging)}
            onDropItem={(nextFolder, itemId) => {
              const item = items.find((entry) => entry.id === itemId)
              if (item) void move(item, nextFolder)
            }}
          />
          {kind === 'PASSWORD' ? (
            <VaultPasswordList
              items={items}
              folders={folders.data ?? []}
              categories={categories.data?.items ?? []}
              unlocked={Boolean(data?.isUnlocked || token)}
              loading={list.isPending}
              error={list.isError ? (list.error instanceof Error ? list.error.message : 'Try again.') : null}
              onRetry={() => void list.refetch()}
              onEdit={(item) => setItemDialog({ kind: 'PASSWORD', item })}
              onDelete={(item) => void mutations.deleteItem.mutateAsync(item.id).then(() => toast.success('Deleted'))}
              onMove={(item, next) => void move(item, next)}
              onDrag={setDragging}
            />
          ) : (
            <VaultDocumentList
              items={items}
              folders={folders.data ?? []}
              categories={categories.data?.items ?? []}
              scope={scope}
              familyId={familyId}
              loading={list.isPending}
              error={list.isError ? (list.error instanceof Error ? list.error.message : 'Try again.') : null}
              onRetry={() => void list.refetch()}
              onEdit={(item) => setItemDialog({ kind: 'FILE', item })}
              onDelete={(item) => void mutations.deleteItem.mutateAsync(item.id).then(() => toast.success('Deleted'))}
              onMove={(item, next) => void move(item, next)}
            />
          )}
          <PageBar state={paging} data={data} />
        </>
      )}

      {pinMode && (
        <VaultPinDialog mode={pinMode} scope={scope} familyId={familyId} onClose={() => setPinMode(null)} onMode={setPinMode} />
      )}
      {itemDialog && (
        <VaultItemDialog
          kind={itemDialog.kind}
          scope={scope}
          familyId={familyId}
          item={itemDialog.item}
          folders={folders.data ?? []}
          defaultFolderId={folderId}
          members={members}
          token={token}
          onClose={() => setItemDialog(null)}
        />
      )}
      {folderDialog && (
        <VaultFolderDialog
          scope={scope}
          familyId={familyId}
          folder={folderDialog === 'new' ? undefined : folderDialog}
          members={members}
          onClose={() => setFolderDialog(null)}
        />
      )}
      {deleteFolder && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title={`Delete the ${deleteFolder.name} folder?`}
            onClose={() => setDeleteFolder(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setDeleteFolder(null)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() =>
                    void mutations.deleteFolder.mutateAsync(deleteFolder.id).then(() => {
                      toast.success('Folder deleted')
                      setDeleteFolder(null)
                    })
                  }
                >
                  Delete folder
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">
              The {deleteFolder.passwordCount + deleteFolder.documentCount} items in it stay in the vault without a folder.
            </p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </div>
  )
}
