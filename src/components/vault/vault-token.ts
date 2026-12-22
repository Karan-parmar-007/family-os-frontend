import { useEffect, useState } from 'react'

function storageKey(scope: string, familyId?: string) {
  return `vault_token_${scope}_${familyId || 'self'}`
}

export function useVaultToken(scope: string, familyId?: string) {
  const [token, setTokenState] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    setTokenState(sessionStorage.getItem(storageKey(scope, familyId)))
  }, [scope, familyId])

  const setToken = (next: string | null) => {
    setTokenState(next)
    if (typeof window === 'undefined') return
    const key = storageKey(scope, familyId)
    if (next) sessionStorage.setItem(key, next)
    else sessionStorage.removeItem(key)
  }

  return [token, setToken, () => setToken(null)] as const
}
