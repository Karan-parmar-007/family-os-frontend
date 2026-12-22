import { useState } from 'react'
import { CheckIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Panel, Section } from '#/components/app/page'
import { SkeletonBlock } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { PageBar } from '#/components/ui/list-pagination'
import { usePagination } from '#/lib/api/pagination'
import { useDebounced } from '#/hooks/use-debounced'
import {
  CATEGORY_TYPE_LABELS,
  useCategories,
  useCategoryMutations,
  type CategoryItem,
  type CategoryScope,
  type CategoryType,
} from '#/hooks/api/use-categories'
import { cn } from '#/lib/utils'

const TYPES = Object.keys(CATEGORY_TYPE_LABELS) as CategoryType[]

function errorText(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback
}

function headingFor(types: CategoryType[] | undefined) {
  const available = types?.length ? types : TYPES
  return available.length === 1 ? `${CATEGORY_TYPE_LABELS[available[0]]} categories` : 'Categories'
}

function helpFor(scope: CategoryScope) {
  return `${
    scope === 'FAMILY'
      ? 'Shared with everyone in this family. They do not appear in your other families.'
      : 'Private to you.'
  } Add one here, or type a new name inside a form.`
}

/** The working part: type tabs, add, search, the list. Sits in a panel or a dialog. */
function CategoryManagerBody({
  scope,
  familyId,
  types,
  primaryAdd = false,
}: {
  scope: CategoryScope
  familyId?: string
  types?: CategoryType[]
  /** In its own dialog, adding is the main action; inside a page it is not. */
  primaryAdd?: boolean
}) {
  const available = types?.length ? types : TYPES
  const [type, setType] = useState<CategoryType>(available[0])
  const [search, setSearch] = useState('')
  const [newName, setNewName] = useState('')
  const q = useDebounced(search.trim())
  const pagination = usePagination([type, q, scope, familyId])
  const { data, isLoading, isError, error, refetch } = useCategories({
    scope,
    categoryType: type,
    familyId,
    q,
    page: pagination.page,
    pageSize: pagination.pageSize,
  })
  const { create } = useCategoryMutations()

  const add = async () => {
    const name = newName.trim()
    if (!name || create.isPending) return
    try {
      await create.mutateAsync({ scope, familyId, categoryType: type, name })
      toast.success(`Category "${name}" added`)
      setNewName('')
    } catch (err) {
      toast.error(errorText(err, 'Could not add the category'))
    }
  }

  const single = available.length === 1
  const typeWord = CATEGORY_TYPE_LABELS[type].toLowerCase()

  return (
    <div className="min-w-0 space-y-4">
      {!single && (
        <div role="group" aria-label="Category type" className="flex flex-wrap gap-1.5">
          {available.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === type}
              onClick={() => setType(t)}
              className={cn(
                'min-h-8 rounded-full border px-3 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11',
                t === type
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-cotton text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {CATEGORY_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
        <div className="flex min-w-0 gap-2">
          <Input
            aria-label={`New ${typeWord} category`}
            value={newName}
            maxLength={64}
            placeholder={`New ${typeWord} category`}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void add()
              }
            }}
            className="flex-1 pointer-coarse:h-11"
          />
          <Button
            type="button"
            variant={primaryAdd ? 'default' : 'outline'}
            onClick={() => void add()}
            disabled={!newName.trim() || create.isPending}
            className="h-10"
          >
            <PlusIcon aria-hidden />
            {create.isPending ? 'Adding…' : 'Add'}
          </Button>
        </div>
        <Input
          type="search"
          aria-label={`Search ${typeWord} categories`}
          value={search}
          placeholder="Search"
          onChange={(e) => setSearch(e.target.value)}
          className="pointer-coarse:h-11"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2" aria-hidden>
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-10 w-full" />
        </div>
      ) : isError ? (
        <div role="alert" className="text-sm">
          <p className="font-medium text-foreground">The categories could not be loaded</p>
          <p className="mt-0.5 text-muted-foreground">{errorText(error, 'Check your connection and try again.')}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : !data || data.items.length === 0 ? (
        <p className="border-t border-border pt-4 text-sm text-muted-foreground">
          {q
            ? `No ${typeWord} category matches "${q}".`
            : `No ${typeWord} categories yet. Name the first one above and press Add.`}
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {data.items.map((cat) => (
            <CategoryRow key={cat.id} category={cat} />
          ))}
        </ul>
      )}
      <PageBar state={pagination} data={data} />
    </div>
  )
}

export function CategoryManager({
  scope,
  familyId,
  types,
  className,
}: {
  scope: CategoryScope
  familyId?: string
  /** Only these types. One type hides the tabs and manages that page's categories. */
  types?: CategoryType[]
  className?: string
}) {
  return (
    <Section title={headingFor(types)} description={helpFor(scope)} className={className}>
      <Panel>
        <CategoryManagerBody scope={scope} familyId={familyId} types={types} />
      </Panel>
    </Section>
  )
}

/** Opens this page's categories in a dialog so the list stays the first thing on the page. */
export function CategoryManageButton({
  scope,
  familyId,
  types,
  className,
}: {
  scope: CategoryScope
  familyId?: string
  types?: CategoryType[]
  className?: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className={className}>
        Categories
      </Button>
      {open && (
        <FosModalOverlay>
          <FosModalPanel title={headingFor(types)} description={helpFor(scope)} onClose={() => setOpen(false)}>
            <CategoryManagerBody scope={scope} familyId={familyId} types={types} primaryAdd />
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </>
  )
}

function CategoryRow({ category }: { category: CategoryItem }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [name, setName] = useState(category.name)
  const { rename, remove } = useCategoryMutations()

  const save = async () => {
    const trimmed = name.trim()
    if (!trimmed || trimmed === category.name) return setEditing(false)
    try {
      await rename.mutateAsync({ id: category.id, name: trimmed })
      toast.success('Category renamed')
      setEditing(false)
    } catch (err) {
      toast.error(errorText(err, 'Could not rename the category'))
    }
  }

  const destroy = async () => {
    try {
      await remove.mutateAsync(category.id)
      toast.success('Category deleted')
    } catch (err) {
      toast.error(errorText(err, 'Could not delete the category'))
      setConfirming(false)
    }
  }

  // Deleting asks first, in the row itself, so no second dialog opens over this one.
  if (confirming) {
    return (
      <li className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className="min-w-0 text-sm">
          <span className="font-medium text-foreground">Delete "{category.name}"?</span>{' '}
          <span className="text-muted-foreground">Items using it keep their current label.</span>
        </p>
        <div className="flex shrink-0 gap-2 max-sm:[&>*]:flex-1">
          <Button type="button" variant="outline" size="sm" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => void destroy()}
            disabled={remove.isPending}
          >
            {remove.isPending ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </li>
    )
  }

  return (
    <li className="flex min-h-12 items-center justify-between gap-2 py-1">
      {editing ? (
        <Input
          autoFocus
          aria-label={`New name for ${category.name}`}
          value={name}
          maxLength={64}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void save()
            } else if (e.key === 'Escape') {
              e.stopPropagation()
              setName(category.name)
              setEditing(false)
            }
          }}
          className="h-9 flex-1 pointer-coarse:h-11"
        />
      ) : (
        <span className="min-w-0 truncate text-sm font-medium text-foreground">{category.name}</span>
      )}
      {category.canEdit && (
        <div className="flex shrink-0 items-center">
          {editing ? (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => void save()}
                disabled={rename.isPending}
                aria-label="Save the new name"
              >
                <CheckIcon aria-hidden />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Cancel renaming"
                className="text-muted-foreground"
                onClick={() => {
                  setName(category.name)
                  setEditing(false)
                }}
              >
                <XIcon aria-hidden />
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setEditing(true)}
                aria-label={`Rename ${category.name}`}
                className="text-muted-foreground"
              >
                <PencilIcon aria-hidden />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setConfirming(true)}
                disabled={remove.isPending}
                aria-label={`Delete ${category.name}`}
                className="text-muted-foreground"
              >
                <Trash2Icon aria-hidden />
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  )
}
