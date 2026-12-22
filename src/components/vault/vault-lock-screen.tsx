import { useState } from 'react'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Panel } from '#/components/app/page'
import { useVaultMutations, type VaultScope } from './vault-api'

export function VaultLockScreen({
  scope,
  familyId,
  canManagePin,
  onUnlocked,
  onForgot,
}: {
  scope: VaultScope
  familyId?: string
  canManagePin: boolean
  onUnlocked: (token: string) => void
  onForgot: () => void
}) {
  const mutations = useVaultMutations(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function unlock(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const res = await mutations.unlock.mutateAsync({
        scope,
        familyId: scope === 'FAMILY' ? familyId : undefined,
        pin,
      })
      onUnlocked(res.token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not unlock the vault')
    }
  }

  return (
    <Panel className="mx-auto max-w-md">
      <form onSubmit={(event) => void unlock(event)} className="space-y-4">
        <Field label="Vault PIN" error={error ?? undefined}>
          {({ id }) => (
            <Input
              id={id}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              required
            />
          )}
        </Field>
        <Button type="submit" className="w-full">
          Open the vault
        </Button>
        {canManagePin ? (
          <Button type="button" variant="ghost" className="w-full" onClick={onForgot}>
            Forgot your PIN?
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Ask a family head to reset the PIN.</p>
        )}
      </form>
    </Panel>
  )
}
