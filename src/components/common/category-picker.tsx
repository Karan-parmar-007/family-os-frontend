import { useId, useState } from 'react'
import { PlusIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { cn } from '#/lib/utils'
import {
  useCategories,
  useCategoryMutations,
  type CategoryScope,
  type CategoryType,
} from '#/hooks/api/use-categories'

export type { CategoryItem } from '#/hooks/api/use-categories'

interface CategoryPickerProps {
  scope: CategoryScope
  categoryType: CategoryType
  familyId?: string
  /** Category id (a name is accepted for older rows). */
  value?: string | null
  onSelect: (category: { id: string; name: string } | null) => void
  label?: string
  placeholder?: string
  className?: string
  allowClear?: boolean
}

/**
 * Pick a category, or make one without leaving the form: "New" opens a name
 * field under the list. With no categories yet the name field is already open.
 */
export function CategoryPicker({
  scope,
  categoryType,
  familyId,
  value,
  onSelect,
  label = 'Category',
  placeholder = 'New category name',
  className = '',
  allowClear = true,
}: CategoryPickerProps) {
  const selectId = useId()
  const [draft, setDraft] = useState('')
  const [adding, setAdding] = useState(false)
  const { data, isLoading, isError, error } = useCategories({ scope, categoryType, familyId, pageSize: 100 })
  const { create } = useCategoryMutations()
  const categories = data?.items ?? []
  const selected = categories.find(
    (c) => c.id === value || c.name.toLowerCase() === (value || '').toLowerCase(),
  )
  const none = !isLoading && !isError && categories.length === 0
  const showDraft = adding || none

  const add = async () => {
    const name = draft.trim()
    if (!name || create.isPending) return
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase())
    if (existing) {
      onSelect({ id: existing.id, name: existing.name })
      setDraft('')
      setAdding(false)
      return
    }
    try {
      const created = await create.mutateAsync({ scope, familyId, categoryType, name })
      toast.success(`Category "${created.name}" added`)
      onSelect({ id: created.id, name: created.name })
      setDraft('')
      setAdding(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add the category')
    }
  }

  return (
    <div className={cn('min-w-0', className)}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
        </label>
      )}

      <div className="flex gap-2">
        <NativeSelect
          id={selectId}
          aria-label={label ? undefined : 'Category'}
          value={selected?.id ?? ''}
          disabled={isLoading}
          onChange={(e) => {
            const id = e.target.value
            if (!id) {
              onSelect(null)
              return
            }
            const cat = categories.find((c) => c.id === id)
            if (cat) onSelect({ id: cat.id, name: cat.name })
          }}
          wrapperClassName="flex-1"
          className="pointer-coarse:h-11"
        >
          {allowClear && <option value="">{isLoading ? 'Loading categories…' : 'None'}</option>}
          {!allowClear && !selected && <option value="">Select a category</option>}
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </NativeSelect>
        {!showDraft && (
          <Button type="button" variant="outline" onClick={() => setAdding(true)} className="h-10">
            <PlusIcon aria-hidden />
            New
          </Button>
        )}
      </div>

      {isError && (
        <p role="alert" className="mt-1.5 text-xs text-negative">
          {error instanceof Error ? error.message : 'Could not load categories'}
        </p>
      )}
      {none && <p className="mt-1.5 text-xs text-muted-foreground">No categories yet. Add the first one below.</p>}

      {showDraft && (
        <div className="mt-2 flex gap-2">
          <Input
            autoFocus={adding}
            aria-label="New category name"
            value={draft}
            maxLength={64}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                void add()
              } else if (e.key === 'Escape' && adding) {
                e.stopPropagation()
                setDraft('')
                setAdding(false)
              }
            }}
            className="flex-1 pointer-coarse:h-11"
          />
          <Button
            type="button"
            variant="outline"
            disabled={!draft.trim() || create.isPending}
            onClick={() => void add()}
            className="h-10"
          >
            {create.isPending ? 'Adding…' : 'Add'}
          </Button>
          {adding && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Cancel the new category"
              onClick={() => {
                setDraft('')
                setAdding(false)
              }}
              className="size-10 text-muted-foreground"
            >
              <XIcon aria-hidden />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
