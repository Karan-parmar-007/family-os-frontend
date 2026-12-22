import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '#/lib/api/client'
import type { Page } from '#/lib/api/pagination'
import { invalidateMoneyViews } from '#/lib/query/invalidate'

export type DebtScope = 'FAMILY' | 'PERSONAL'

export interface Debt {
  id: string
  scope: DebtScope
  familyId?: string | null
  ownerType: 'MEMBER' | 'FAMILY' | 'SELF'
  ownerUserId?: string | null
  name: string
  counterparty?: string | null
  dueDate?: string | null
  startedOn?: string | null
  interestRate?: number | null
  notes?: string | null
  amount: number
  amountPaid: number
  remainingAmount: number
  hasEmi: boolean
  addEmiToPaid: boolean
  categoryId?: string | null
  documentId?: string | null
  letEveryoneEdit: boolean
  canEdit: boolean
  status: 'OPEN' | 'SETTLED'
  isOverdue: boolean
  progressPct: number
}

export interface DebtPayment {
  id: string
  amount: number
  paidAt: string
  note?: string | null
  source: string
  affectsBalance: boolean
  movedSavings: boolean
  remainingAfter: number
  createdByName?: string | null
}

export interface DebtChange {
  id: string
  kind: string
  paymentId?: string | null
  amountBefore?: number | null
  amountAfter?: number | null
  paidBefore?: number | null
  paidAfter?: number | null
  note?: string | null
  createdByName?: string | null
  createdAt: string
}

export interface DebtDetail extends Debt {
  payments: DebtPayment[]
  changes: DebtChange[]
}

export interface DebtSummary {
  borrowed: { total: number; paid: number; remaining: number; openCount: number }
  overdueCount: number
  nextDue: { id: string; name: string; dueDate: string; remainingAmount: number } | null
}

export interface DebtListParams {
  page: number
  page_size: number
  q?: string
  status?: string
  overdue?: boolean
}

function scopeParams(scope: DebtScope, familyId?: string) {
  return {
    scope,
    ...(scope === 'FAMILY' && familyId ? { family_id: familyId } : {}),
  }
}

export function useDebts(scope: DebtScope, familyId: string | undefined, params: DebtListParams) {
  return useQuery({
    queryKey: ['simple-debts', scope, familyId ?? null, 'list', params] as const,
    queryFn: () =>
      apiFetch<Page<Debt>>('/api/familyos/debts', {
        params: { ...scopeParams(scope, familyId), ...params },
      }),
    enabled: scope === 'PERSONAL' || Boolean(familyId),
  })
}

export function useDebtSummary(scope: DebtScope, familyId: string | undefined) {
  return useQuery({
    queryKey: ['simple-debts', scope, familyId ?? null, 'summary'] as const,
    queryFn: () =>
      apiFetch<DebtSummary>('/api/familyos/debts/summary', {
        params: scopeParams(scope, familyId),
      }),
    enabled: scope === 'PERSONAL' || Boolean(familyId),
  })
}

export function useDebt(id: string | null) {
  return useQuery({
    queryKey: ['simple-debts', 'detail', id] as const,
    queryFn: () => apiFetch<DebtDetail>(`/api/familyos/debts/${id}`),
    enabled: Boolean(id),
  })
}

export function useDebtMutations() {
  const qc = useQueryClient()
  const done = () => invalidateMoneyViews(qc)
  return {
    create: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch<Debt>('/api/familyos/debts', { method: 'POST', json: body }),
      onSuccess: done,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        apiFetch<Debt>(`/api/familyos/debts/${id}`, { method: 'PATCH', json: body }),
      onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiFetch<void>(`/api/familyos/debts/${id}`, { method: 'DELETE' }),
      onSuccess: done,
    }),
    addPayment: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        apiFetch<Debt>(`/api/familyos/debts/${id}/payments`, { method: 'POST', json: body }),
      onSuccess: done,
    }),
    updatePayment: useMutation({
      mutationFn: ({ id, paymentId, body }: { id: string; paymentId: string; body: Record<string, unknown> }) =>
        apiFetch<Debt>(`/api/familyos/debts/${id}/payments/${paymentId}`, { method: 'PATCH', json: body }),
      onSuccess: done,
    }),
    removePayment: useMutation({
      mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
        apiFetch<Debt>(`/api/familyos/debts/${id}/payments/${paymentId}`, { method: 'DELETE' }),
      onSuccess: done,
    }),
  }
}
