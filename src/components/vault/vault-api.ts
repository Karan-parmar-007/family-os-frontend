import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '#/lib/api/client'
import type { Page } from '#/lib/api/pagination'
import type { TagColor } from './tags'

export type VaultScope = 'FAMILY' | 'PERSONAL'
export type VaultKind = 'PASSWORD' | 'FILE'

export interface VaultItem {
  id: string
  scope: VaultScope
  familyId?: string | null
  ownerUserId: string
  kind: VaultKind | 'DOCUMENT'
  title: string
  category?: string | null
  categoryId?: string | null
  folderId?: string | null
  username?: string | null
  notes?: string | null
  secret?: string | null
  canEdit: boolean
  isProtected: boolean
  forPartyType: 'MEMBER' | 'FAMILY' | 'SELF'
  forUserId?: string | null
  documentId?: string | null
  letEveryoneEdit: boolean
}

export interface VaultFolder {
  id: string
  name: string
  color: string
  forPartyType: string
  forUserId?: string | null
  passwordCount: number
  documentCount: number
  canEdit: boolean
}

export interface VaultListResponse extends Page<VaultItem> {
  pinConfigured: boolean
  isUnlocked: boolean
  passwordCount: number
  documentCount: number
  canManagePin: boolean
}

function vaultHeaders(token: string | null) {
  return token ? { 'X-Vault-Token': token } : undefined
}

export function useVaultItems(
  params: {
    scope: VaultScope
    familyId?: string
    kind: VaultKind
    q?: string
    categoryId?: string
    folder?: string
    person?: string
    page: number
  },
  token: string | null,
) {
  return useQuery({
    queryKey: ['vault', params.scope, params.familyId ?? null, 'items', params, Boolean(token)] as const,
    queryFn: () =>
      apiFetch<VaultListResponse>('/api/familyos/vault/items', {
        params: {
          scope: params.scope,
          family_id: params.scope === 'FAMILY' ? params.familyId : undefined,
          kind: params.kind,
          q: params.q || undefined,
          category_id: params.categoryId || undefined,
          folder: params.folder || undefined,
          person: params.person || undefined,
          sort: 'category',
          page: params.page,
          page_size: 100,
        },
        headers: vaultHeaders(token),
      }),
  })
}

export function useVaultFolders(scope: VaultScope, familyId?: string) {
  return useQuery({
    queryKey: ['vault', scope, familyId ?? null, 'folders'] as const,
    queryFn: () =>
      apiFetch<VaultFolder[]>('/api/familyos/vault/folders', {
        params: { scope, family_id: scope === 'FAMILY' ? familyId : undefined },
      }),
  })
}

export function useVaultMutations(token: string | null) {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['vault'] })
  const headers = vaultHeaders(token)
  return {
    createItem: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch<VaultItem>('/api/familyos/vault/items', { method: 'POST', json: body, headers }),
      onSuccess: refresh,
    }),
    updateItem: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        apiFetch<VaultItem>(`/api/familyos/vault/items/${id}`, { method: 'PATCH', json: body, headers }),
      onSuccess: refresh,
    }),
    deleteItem: useMutation({
      mutationFn: (id: string) => apiFetch<void>(`/api/familyos/vault/items/${id}`, { method: 'DELETE' }),
      onSuccess: refresh,
    }),
    createFolder: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch<VaultFolder>('/api/familyos/vault/folders', { method: 'POST', json: body }),
      onSuccess: refresh,
    }),
    updateFolder: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        apiFetch<VaultFolder>(`/api/familyos/vault/folders/${id}`, { method: 'PATCH', json: body }),
      onSuccess: refresh,
    }),
    deleteFolder: useMutation({
      mutationFn: (id: string) => apiFetch<void>(`/api/familyos/vault/folders/${id}`, { method: 'DELETE' }),
      onSuccess: refresh,
    }),
    setupPin: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch('/api/familyos/vault/setup-pin', { method: 'POST', json: body }),
      onSuccess: refresh,
    }),
    changePin: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch('/api/familyos/vault/change-pin', { method: 'POST', json: body }),
    }),
    requestReset: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch<{ message: string; emailHint: string }>('/api/familyos/vault/pin-reset/request', {
          method: 'POST',
          json: body,
        }),
    }),
    confirmReset: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch('/api/familyos/vault/pin-reset/confirm', { method: 'POST', json: body }),
    }),
    unlock: useMutation({
      mutationFn: (body: Record<string, unknown>) =>
        apiFetch<{ token: string }>('/api/familyos/vault/unlock', { method: 'POST', json: body }),
    }),
  }
}

export type { TagColor }
