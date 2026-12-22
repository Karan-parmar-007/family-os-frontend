import { describe, expect, it } from 'vitest'
import { groupByCategory } from './grouping'
import { categoryTag } from './tags'

describe('groupByCategory', () => {
  it('sorts categories A to Z and puts no category last', () => {
    const groups = groupByCategory([
      { title: 'Zed', categoryId: '2', category: 'email' },
      { title: 'Ann', categoryId: null, category: null },
      { title: 'Bob', categoryId: '1', category: 'Bank' },
    ])
    expect(groups.map((group) => group.name)).toEqual(['Bank', 'email', 'No category'])
  })

  it('sorts items inside a group by title', () => {
    const groups = groupByCategory([
      { title: 'zeta', categoryId: '1', category: 'Bank' },
      { title: 'Alpha', categoryId: '1', category: 'Bank' },
    ])
    expect(groups[0].items.map((item) => item.title)).toEqual(['Alpha', 'zeta'])
  })

  it('returns an empty list for no items', () => {
    expect(groupByCategory([])).toEqual([])
  })
})

describe('categoryTag', () => {
  it('is stable for the same id and honours a valid colour', () => {
    expect(categoryTag({ id: 'abc' })).toBe(categoryTag({ id: 'abc' }))
    expect(categoryTag({ id: 'abc', color: 'teal' })).toBe('teal')
  })
})
