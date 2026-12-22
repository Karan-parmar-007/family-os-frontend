import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckIcon, CopyIcon, Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Panel, Section } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { apiFetch, ApiError } from '#/lib/api'

interface AccessToken {
  id: string
  name: string
  tokenPrefix: string
  readOnly: boolean
  lastUsedAt: string | null
  expiresAt: string | null
  createdAt: string
}

interface CreatedToken extends AccessToken {
  token: string
}

const CREATE_FORM_ID = 'create-token-form'

function day(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function AccessTokensSection() {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [readOnly, setReadOnly] = useState(true)
  const [revealed, setRevealed] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [revoking, setRevoking] = useState<AccessToken | null>(null)

  const tokens = useQuery({
    queryKey: ['access-tokens'],
    queryFn: () => apiFetch<AccessToken[]>('/api/familyos/access-tokens'),
  })

  const create = useMutation({
    mutationFn: () =>
      apiFetch<CreatedToken>('/api/familyos/access-tokens', {
        method: 'POST',
        json: { name: name.trim(), readOnly },
      }),
    onSuccess: (created) => {
      setRevealed(created.token)
      setName('')
      toast.success('Token created. Copy it now. It will not be shown again.')
      void queryClient.invalidateQueries({ queryKey: ['access-tokens'] })
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not create the token'),
  })

  const revoke = useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/familyos/access-tokens/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Token revoked')
      void queryClient.invalidateQueries({ queryKey: ['access-tokens'] })
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not revoke the token'),
  })

  const openDialog = () => {
    setCopied(false)
    setDialogOpen(true)
  }

  // Closing the dialog is the moment the secret is gone for good.
  const closeDialog = () => {
    setDialogOpen(false)
    setRevealed(null)
    setCopied(false)
  }

  const list = tokens.data ?? []

  return (
    <Section
      title="Agent access"
      action={
        <Button variant="outline" onClick={openDialog}>
          Create token
        </Button>
      }
    >
      <p className="mb-4 max-w-[62ch] text-sm text-muted-foreground">
        A token is a password you give to an outside AI agent so it can work with your Family OS
        for you. The agent connects through the MCP endpoint{' '}
        <span className="code whitespace-nowrap text-foreground">POST /api/familyos/mcp</span> and
        sends the token with each request. A read-only token lets it look things up; a full token
        also lets it record money. Revoke a token and the agent using it is cut off at once.
      </p>

      {tokens.isLoading ? (
        <SkeletonRows rows={2} />
      ) : tokens.isError ? (
        <ErrorState title="Your tokens could not be loaded" onRetry={() => void tokens.refetch()}>
          {tokens.error instanceof ApiError && tokens.error.status === 403
            ? 'This session is not allowed to manage tokens. Sign in with your email and password, then come back here.'
            : undefined}
        </ErrorState>
      ) : list.length === 0 ? (
        <EmptyState
          title="No tokens yet"
          action={
            <Button variant="outline" onClick={openDialog}>
              Create token
            </Button>
          }
        >
          Each agent you connect gets its own named token, listed here with when it was last used.
        </EmptyState>
      ) : (
        <Panel padded={false}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col" className="max-sm:hidden">Access</th>
                <th scope="col" className="max-sm:hidden">Last used</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((token) => (
                <tr key={token.id}>
                  <td className="w-full max-w-0">
                    <span className="block truncate font-medium text-foreground">{token.name}</span>
                    <span className="code block truncate text-xs text-muted-foreground">
                      {token.tokenPrefix}…
                    </span>
                    <span className="block truncate text-xs text-muted-foreground sm:hidden">
                      {token.readOnly ? 'Read only' : 'Can make changes'},{' '}
                      {token.lastUsedAt ? `last used ${day(token.lastUsedAt)}` : 'not used yet'}
                    </span>
                    {token.expiresAt && (
                      <span className="block truncate text-xs text-muted-foreground">
                        Expires {day(token.expiresAt)}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap max-sm:hidden">
                    {token.readOnly ? 'Read only' : 'Can make changes'}
                  </td>
                  <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                    {token.lastUsedAt ? day(token.lastUsedAt) : 'Not used yet'}
                  </td>
                  <td className="num">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={revoke.isPending}
                      aria-label={`Revoke ${token.name}`}
                      onClick={() => setRevoking(token)}
                    >
                      Revoke
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      {dialogOpen && !revealed && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Create a token"
            description="One token per agent, so you can cut one off without touching the others."
            onClose={closeDialog}
            footer={
              <>
                <Button type="button" variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form={CREATE_FORM_ID}
                  disabled={create.isPending || !name.trim()}
                >
                  {create.isPending && <Loader2Icon className="animate-spin" aria-hidden />}
                  Create token
                </Button>
              </>
            }
          >
            <form
              id={CREATE_FORM_ID}
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                if (!name.trim() || create.isPending) return
                create.mutate()
              }}
            >
              <div className="min-w-0">
                <label htmlFor="token-name" className="mb-1.5 block text-sm font-medium">
                  Name
                </label>
                <Input
                  id="token-name"
                  value={name}
                  maxLength={100}
                  autoComplete="off"
                  aria-describedby="token-name-help"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Laptop agent"
                />
                <p id="token-name-help" className="mt-1.5 text-xs text-muted-foreground">
                  Name it after the agent or the device, so you know which one to revoke later.
                </p>
              </div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[6px] border border-input px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={readOnly}
                  onChange={(event) => setReadOnly(event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Read only</span>
                  <span className="block text-xs text-muted-foreground">
                    The agent can look things up but cannot add or change anything. Untick to let
                    it record money.
                  </span>
                </span>
              </label>
            </form>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {revealed && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Copy your token now"
            footer={
              <Button type="button" onClick={closeDialog}>
                I have copied it
              </Button>
            }
          >
            <p className="text-sm">
              This is the only time the token is shown. Once you close this, you will not see it
              again; if you lose it, revoke it and create a new one.
            </p>
            <p className="code mt-3 select-all break-all rounded-[6px] border border-border bg-secondary px-3 py-2.5 text-sm text-foreground">
              {revealed}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3 w-full sm:w-auto"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(revealed)
                  setCopied(true)
                  toast.success('Token copied')
                } catch {
                  toast.error('Could not copy the token')
                }
              }}
            >
              {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
              {copied ? 'Copied' : 'Copy token'}
            </Button>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {revoking && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Revoke this token?"
            onClose={() => setRevoking(null)}
            footer={
              <>
                <Button type="button" variant="outline" onClick={() => setRevoking(null)}>
                  Keep it
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={revoke.isPending}
                  onClick={() => {
                    revoke.mutate(revoking.id)
                    setRevoking(null)
                  }}
                >
                  Revoke token
                </Button>
              </>
            }
          >
            <p className="text-sm">
              The agent using <span className="font-medium">{revoking.name}</span> stops working
              straight away. This cannot be undone; to reconnect it you create a new token.
            </p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </Section>
  )
}
