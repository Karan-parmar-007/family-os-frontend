export interface CategoryGroup<T> {
  key: string
  categoryId: string | null
  name: string
  items: T[]
}

/** Groups by category, A to Z ignoring case; items with no category come last. */
export function groupByCategory<T extends { categoryId?: string | null; category?: string | null; title: string }>(
  items: T[],
): CategoryGroup<T>[] {
  const groups = new Map<string, CategoryGroup<T>>()
  for (const item of items) {
    const categoryId = item.categoryId ?? null
    const key = categoryId ?? 'none'
    const name = categoryId ? item.category || 'Category' : 'No category'
    const group = groups.get(key) ?? { key, categoryId, name, items: [] }
    group.items.push(item)
    groups.set(key, group)
  }
  const named = [...groups.values()].filter((group) => group.categoryId)
  const none = groups.get('none')
  named.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  for (const group of named) {
    group.items.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  }
  if (none) none.items.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  return none ? [...named, none] : named
}
