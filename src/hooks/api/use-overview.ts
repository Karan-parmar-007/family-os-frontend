import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '#/lib/api/client'

export interface MonthTotal {
  month: string
  income: number
  expense: number
  net: number
}

export interface CategoryTotal {
  categoryId: string | null
  name: string
  total: number
}

export interface Overview {
  scope: 'FAMILY' | 'PERSONAL'
  familyId: string | null
  currency: string | null
  balance: number
  thisMonth: { income: number; expense: number; net: number }
  lastMonth: { income: number; expense: number; net: number }
  monthly: MonthTotal[]
  expenseByCategory: CategoryTotal[]
  incomeByCategory: CategoryTotal[]
  balanceTrend: { date: string; balance: number }[]
  byMember: { userId: string; name: string; income: number; expense: number }[]
  debts: {
    borrowedRemaining: number
    openCount: number
    overdueCount: number
  }
  upcoming: { ruleId: string; name: string; kind: string; amount: number; nextRunAt: string }[]
  upcoming30d: { income: number; expense: number }
  recent: { id: string; kind: string; title: string; amount: number; occurredAt: string; categoryName: string | null }[]
}

export function useOverview(scope: 'FAMILY' | 'PERSONAL', familyId?: string) {
  return useQuery({
    queryKey: ['analytics', 'overview', scope, familyId ?? null],
    queryFn: () =>
      apiFetch<Overview>('/api/familyos/analytics/overview', {
        params: {
          scope,
          ...(familyId ? { family_id: familyId } : {}),
          months: 6,
        },
      }),
    enabled: scope === 'PERSONAL' || Boolean(familyId),
    staleTime: 30_000,
  })
}
