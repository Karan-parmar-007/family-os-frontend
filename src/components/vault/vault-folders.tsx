import { useState } from 'react'
import { FolderIcon, MoreVerticalIcon } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { EmptyState, ErrorState, SkeletonBlock } from '#/components/app/states'
import { cn } from '#/lib/utils'
import { TAG_CLASS, asTag } from './tags'
import type { VaultFolder, VaultKind, VaultScope } from './vault-api'

export function VaultFolders({
  folders,
  loading,
  error,
  onRetry,
  kind,
  scope,
  selectedId,
  onSelect,
  onNew,
  onEdit,
  onDelete,
  dragging,
  onDropItem,
}: {
  folders: VaultFolder[]
  loading: boolean
  error: string | null
  onRetry: () => void
  kind: VaultKind
  scope: VaultScope
  selectedId: string | null
  onSelect: (id: string | null) => void
  onNew: () => void
  onEdit: (folder: VaultFolder) => void
  onDelete: (folder: VaultFolder) => void
  dragging: boolean
  onDropItem: (folderId: string | null, itemId: string) => void
}) {
  const [over, setOver] = useState<string | null>(null)

  function dropProps(id: string | null) {
    return {
      onDragOver: (event: React.DragEvent) => {
        if (event.dataTransfer.types.includes('application/x-fos-vault-item')) {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
        }
      },
      onDragEnter: () => setOver(id ?? 'none'),
      onDragLeave: () => setOver(null),
      onDrop: (event: React.DragEvent) => {
        event.preventDefault()
        setOver(null)
        const itemId = event.dataTransfer.getData('application/x-fos-vault-item')
        if (itemId) onDropItem(id, itemId)
      },
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg">Folders</h2>
        <Button type="button" variant="ghost" onClick={onNew}>
          New folder
        </Button>
      </div>
      {loading && <SkeletonBlock className="h-24 w-full" />}
      {error && (
        <ErrorState title="Folders could not be loaded" onRetry={onRetry}>
          {error}
        </ErrorState>
      )}
      {!loading && !error && folders.length === 0 && (
        <EmptyState title="No folders yet" action={<Button variant="outline" onClick={onNew}>New folder</Button>}>
          Group logins for the same place, like your bank or school, into a folder.
        </EmptyState>
      )}
      {!loading && !error && folders.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {folders.map((folder) => {
            const tag = asTag(folder.color) ?? 'slate'
            const count = kind === 'PASSWORD' ? folder.passwordCount : folder.documentCount
            const selected = selectedId === folder.id
            return (
              <div
                key={folder.id}
                className={cn(
                  'relative rounded-[8px] border border-border border-l-4 bg-card',
                  TAG_CLASS[tag].edge,
                  selected && 'ring-2 ring-focus',
                  over === folder.id && cn(TAG_CLASS[tag].soft, 'ring-2 ring-focus'),
                )}
                {...dropProps(folder.id)}
              >
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(selected ? null : folder.id)}
                  className="w-full p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <FolderIcon className={cn('size-5', TAG_CLASS[tag].icon)} aria-hidden />
                  <span className="mt-2 block truncate text-sm font-medium text-foreground">{folder.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {count} {kind === 'PASSWORD' ? (count === 1 ? 'password' : 'passwords') : count === 1 ? 'document' : 'documents'}
                  </span>
                  {scope === 'FAMILY' && folder.forUserId && (
                    <span className="mt-0.5 block text-xs text-muted-foreground">For one person</span>
                  )}
                </button>
                {folder.canEdit && (
                  <div className="absolute right-1 top-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Folder options for ${folder.name}`}>
                          <MoreVerticalIcon aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => onEdit(folder)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onDelete(folder)}>Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            )
          })}
          {dragging && (
            <div
              className={cn('rounded-[8px] border border-dashed border-border p-3 text-sm', over === 'none' && 'ring-2 ring-focus')}
              {...dropProps(null)}
            >
              Not in a folder
            </div>
          )}
        </div>
      )}
      {selectedId && (
        <p className="text-sm text-muted-foreground">
          Showing the {folders.find((folder) => folder.id === selectedId)?.name ?? 'selected'} folder{' '}
          <Button type="button" variant="ghost" size="sm" onClick={() => onSelect(null)}>
            Show everything
          </Button>
        </p>
      )}
    </section>
  )
}
