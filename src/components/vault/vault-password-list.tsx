import { useState } from 'react'
import { CopyIcon, EyeIcon, EyeOffIcon, GripVerticalIcon, MoreVerticalIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ListPanel } from '#/components/app/list'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { cn } from '#/lib/utils'
import { groupByCategory } from './grouping'
import { TAG_CLASS, categoryTag } from './tags'
import type { VaultFolder, VaultItem } from './vault-api'

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(label)
  } catch {
    toast.error('Copy did not work; select the text instead')
  }
}

export function VaultPasswordList({
  items,
  folders,
  categories,
  unlocked,
  loading,
  error,
  onRetry,
  onEdit,
  onDelete,
  onMove,
  onDrag,
}: {
  items: VaultItem[]
  folders: VaultFolder[]
  categories: { id: string; name: string; color?: string | null }[]
  unlocked: boolean
  loading: boolean
  error: string | null
  onRetry: () => void
  onEdit: (item: VaultItem) => void
  onDelete: (item: VaultItem) => void
  onMove: (item: VaultItem, folderId: string | null) => void
  onDrag: (id: string | null) => void
}) {
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [notesOpen, setNotesOpen] = useState<Record<string, boolean>>({})

  if (loading) return <SkeletonRows rows={4} />
  if (error) {
    return (
      <ErrorState title="Passwords could not be loaded" onRetry={onRetry}>
        {error}
      </ErrorState>
    )
  }
  if (items.length === 0) {
    return <EmptyState title="No passwords here">Add a password, or clear the filters.</EmptyState>
  }

  const groups = groupByCategory(items)
  return (
    <div className="space-y-6">
      {groups.map((group) => {
        const category = categories.find((item) => item.id === group.categoryId)
        const tag = category ? categoryTag(category) : 'slate'
        return (
          <section key={group.key} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className={cn('size-2.5 rounded-full', TAG_CLASS[tag].swatch)} aria-hidden />
              <h3 className="text-sm font-medium text-foreground">{group.name}</h3>
              <span className="text-xs text-muted-foreground">{group.items.length}</span>
            </div>
            <ListPanel>
              {group.items.map((item) => {
                const folder = folders.find((entry) => entry.id === item.folderId)
                return (
                  <li
                    key={item.id}
                    draggable={item.canEdit}
                    onDragStart={(event) => {
                      event.dataTransfer.setData('application/x-fos-vault-item', item.id)
                      event.dataTransfer.effectAllowed = 'move'
                      onDrag(item.id)
                    }}
                    onDragEnd={() => onDrag(null)}
                    className="px-4 py-3"
                  >
                    <div className="flex items-start gap-2">
                      {item.canEdit && <GripVerticalIcon className="mt-1 hidden size-4 text-muted-foreground pointer-fine:block" aria-hidden />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {unlocked ? item.username || 'No username' : 'Unlock to see the username'}
                        </p>
                        {folder && <p className="text-xs text-muted-foreground">{folder.name}</p>}
                        {unlocked && item.secret && (
                          <p className="mt-1 font-mono text-sm">{shown[item.id] ? item.secret : '••••••••'}</p>
                        )}
                        {item.notes && (
                          <button
                            type="button"
                            className="mt-1 text-xs text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                            onClick={() => setNotesOpen((current) => ({ ...current, [item.id]: !current[item.id] }))}
                          >
                            Notes
                          </button>
                        )}
                        {notesOpen[item.id] && item.notes && (
                          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{item.notes}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center">
                        {unlocked && item.username && (
                          <Button type="button" variant="ghost" size="icon" aria-label={`Copy username for ${item.title}`} onClick={() => void copyText(item.username || '', 'Username copied')}>
                            <CopyIcon aria-hidden />
                          </Button>
                        )}
                        {unlocked && item.secret && (
                          <>
                            <Button type="button" variant="ghost" size="icon" aria-label={`Copy password for ${item.title}`} onClick={() => void copyText(item.secret || '', 'Password copied')}>
                              <CopyIcon aria-hidden />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={shown[item.id] ? `Hide password for ${item.title}` : `Show password for ${item.title}`}
                              onClick={() => setShown((current) => ({ ...current, [item.id]: !current[item.id] }))}
                            >
                              {shown[item.id] ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
                            </Button>
                          </>
                        )}
                        {item.canEdit && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" variant="ghost" size="icon" aria-label={`Actions for ${item.title}`}>
                                <MoreVerticalIcon aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => onEdit(item)}>Edit</DropdownMenuItem>
                              {folders.map((entry) => (
                                <DropdownMenuItem key={entry.id} onSelect={() => onMove(item, entry.id)}>
                                  Move to {entry.name}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuItem onSelect={() => onMove(item, null)}>No folder</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => onDelete(item)}>Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ListPanel>
          </section>
        )
      })}
    </div>
  )
}
