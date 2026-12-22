import { useState } from 'react'
import { MoreVerticalIcon } from 'lucide-react'
import { ListPanel } from '#/components/app/list'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { documentsApi } from '#/lib/api/endpoints/documents'
import { cn } from '#/lib/utils'
import { groupByCategory } from './grouping'
import { TAG_CLASS, categoryTag } from './tags'
import type { VaultFolder, VaultItem, VaultScope } from './vault-api'

export function VaultDocumentList({
  items,
  folders,
  categories,
  scope,
  familyId,
  loading,
  error,
  onRetry,
  onEdit,
  onDelete,
  onMove,
}: {
  items: VaultItem[]
  folders: VaultFolder[]
  categories: { id: string; name: string; color?: string | null }[]
  scope: VaultScope
  familyId?: string
  loading: boolean
  error: string | null
  onRetry: () => void
  onEdit: (item: VaultItem) => void
  onDelete: (item: VaultItem) => void
  onMove: (item: VaultItem, folderId: string | null) => void
}) {
  const [notesOpen, setNotesOpen] = useState<Record<string, boolean>>({})
  if (loading) return <SkeletonRows rows={3} />
  if (error) {
    return (
      <ErrorState title="Documents could not be loaded" onRetry={onRetry}>
        {error}
      </ErrorState>
    )
  }
  if (items.length === 0) return <EmptyState title="No documents here">Add a document, or clear the filters.</EmptyState>

  return (
    <div className="space-y-6">
      {groupByCategory(items).map((group) => {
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
                const href = item.documentId
                  ? scope === 'PERSONAL' || !familyId
                    ? documentsApi.userContentUrl(item.documentId)
                    : documentsApi.contentUrl(familyId, item.documentId)
                  : null
                return (
                  <li key={item.id} className="flex items-start gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                      {folder && <p className="text-xs text-muted-foreground">{folder.name}</p>}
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
                        <p className="mt-1 whitespace-pre-wrap text-sm">{item.notes}</p>
                      )}
                    </div>
                    {href && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={href} target="_blank" rel="noreferrer">
                          Open
                        </a>
                      </Button>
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
