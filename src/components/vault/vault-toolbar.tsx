import { FilterBar } from '#/components/app/page'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import type { VaultKind, VaultScope } from './vault-api'

export function VaultToolbar({
  kind,
  scope,
  search,
  onSearch,
  categoryId,
  onCategory,
  categories,
  person,
  onPerson,
  members,
  onClear,
}: {
  kind: VaultKind
  scope: VaultScope
  search: string
  onSearch: (value: string) => void
  categoryId: string
  onCategory: (value: string) => void
  categories: { id: string; name: string }[]
  person: string
  onPerson: (value: string) => void
  members: { id: string; name: string }[]
  onClear: () => void
}) {
  const filtered = Boolean(search || categoryId || person)
  return (
    <FilterBar>
      <Input
        type="search"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        placeholder={kind === 'PASSWORD' ? 'Search by service' : 'Search by title'}
        aria-label={kind === 'PASSWORD' ? 'Search by service' : 'Search by title'}
        className="col-span-2 sm:max-w-xs"
      />
      <NativeSelect aria-label="Category" value={categoryId} onChange={(e) => onCategory(e.target.value)}>
        <option value="">All categories</option>
        <option value="none">No category</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </NativeSelect>
      {scope === 'FAMILY' && (
        <NativeSelect aria-label="Person" value={person} onChange={(e) => onPerson(e.target.value)}>
          <option value="">Anyone</option>
          <option value="FAMILY">Everyone in the family</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </NativeSelect>
      )}
      {filtered && (
        <Button type="button" variant="ghost" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </FilterBar>
  )
}
