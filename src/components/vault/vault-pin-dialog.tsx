import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { useVaultMutations, type VaultScope } from './vault-api'

export function VaultPinDialog({
  mode,
  scope,
  familyId,
  onClose,
  onMode,
}: {
  mode: 'setup' | 'change' | 'reset'
  scope: VaultScope
  familyId?: string
  onClose: () => void
  onMode: (mode: 'setup' | 'change' | 'reset') => void
}) {
  const mutations = useVaultMutations(null)
  const bodyBase = { scope, familyId: scope === 'FAMILY' ? familyId : undefined }
  const [currentPin, setCurrentPin] = useState('')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [hint, setHint] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (mode !== 'reset' || hint) {
      if (pin.length < 4) {
        setError('Use at least 4 characters')
        return
      }
      if (pin !== confirm) {
        setError('The two PINs do not match')
        return
      }
    }
    try {
      if (mode === 'setup') {
        await mutations.setupPin.mutateAsync({ ...bodyBase, pin })
        toast.success('Vault PIN set')
        onClose()
      } else if (mode === 'change') {
        await mutations.changePin.mutateAsync({ ...bodyBase, currentPin, newPin: pin })
        toast.success('Vault PIN changed')
        onClose()
      } else if (!hint) {
        const res = await mutations.requestReset.mutateAsync(bodyBase)
        setHint(res.emailHint)
      } else {
        await mutations.confirmReset.mutateAsync({ ...bodyBase, code, newPin: pin })
        toast.success('PIN reset. Unlock with your new PIN.')
        onClose()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the PIN')
    }
  }

  const title = mode === 'setup' ? 'Set a vault PIN' : mode === 'change' ? 'Change PIN' : 'Reset PIN'

  return (
    <FosModalOverlay>
      <FosModalPanel
        size="sm"
        title={title}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="vault-pin-form">
              {mode === 'reset' && !hint ? 'Email me a code' : 'Save PIN'}
            </Button>
          </>
        }
      >
        <form id="vault-pin-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          {mode === 'change' && (
            <Field label="Current PIN">
              {({ id }) => (
                <Input id={id} type="password" inputMode="numeric" autoComplete="off" value={currentPin} onChange={(e) => setCurrentPin(e.target.value)} required />
              )}
            </Field>
          )}
          {mode === 'reset' && !hint && <p className="text-sm text-muted-foreground">We will email an 8-digit code to you.</p>}
          {mode === 'reset' && hint && (
            <>
              <p className="text-sm text-muted-foreground">We sent an 8-digit code to {hint}</p>
              <Field label="Code">
                {({ id }) => (
                  <Input
                    id={id}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    pattern="\d{8}"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                  />
                )}
              </Field>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  void mutations.requestReset.mutateAsync(bodyBase).then((res) => setHint(res.emailHint)).catch((err) => setError(err instanceof Error ? err.message : 'Could not send a new code'))
                }
              >
                Send a new code
              </Button>
            </>
          )}
          {(mode !== 'reset' || hint) && (
            <>
              <Field label="New PIN">
                {({ id }) => (
                  <Input id={id} type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} required />
                )}
              </Field>
              <Field label="Confirm PIN">
                {({ id }) => (
                  <Input id={id} type="password" inputMode="numeric" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
                )}
              </Field>
            </>
          )}
          {mode === 'change' && (
            <Button type="button" variant="ghost" onClick={() => onMode('reset')}>
              Forgot your PIN?
            </Button>
          )}
          {error && (
            <p role="alert" className="text-sm text-negative">
              {error}
            </p>
          )}
        </form>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
