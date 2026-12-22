import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { cn } from '#/lib/utils'
import { TAG_CLASS, TAG_COLORS, TAG_LABEL, asTag, type TagColor } from './tags'
import { useVaultMutations, type VaultFolder, type VaultScope } from './vault-api'

export function VaultFolderDialog({
  scope,
  familyId,
  folder,
  members,
  onClose,
}: {
  scope: VaultScope
  familyId?: string
  folder?: VaultFolder
  members: { id: string; name: string }[]
  onClose: () => void
}) {
  const mutations = useVaultMutations(null)
  const [name, setName] = useState(folder?.name ?? '')
  const [color, setColor] = useState<TagColor>(asTag(folder?.color) ?? 'slate')
  const [forUserId, setForUserId] = useState(folder?.forUserId ?? '')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      scope,
      familyId: scope === 'FAMILY' ? familyId : undefined,
      name: name.trim(),
      color,
      forPartyType: scope === 'PERSONAL' ? 'SELF' : forUserId ? 'MEMBER' : 'FAMILY',
      forUserId: scope === 'FAMILY' && forUserId ? forUserId : undefined,
    }
    try {
      if (folder) await mutations.updateFolder.mutateAsync({ id: folder.id, body })
      else await mutations.createFolder.mutateAsync(body)
      toast.success(folder ? 'Folder updated' : 'Folder added')
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the folder')
    }
  }

  return (
    <FosModalOverlay>
      <FosModalPanel
        size="sm"
        title={folder ? 'Edit folder' : 'New folder'}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="vault-folder-form">
              Save folder
            </Button>
          </>
        }
      >
        <form id="vault-folder-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          <Field label="Name">
            {({ id }) => <Input id={id} value={name} maxLength={64} onChange={(e) => setName(e.target.value)} required />}
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium text-foreground">Colour</p>
            <div role="radiogroup" aria-label="Folder colour" className="flex flex-wrap gap-2">
              {TAG_COLORS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  role="radio"
                  aria-checked={color === tag}
                  aria-label={TAG_LABEL[tag]}
                  onClick={() => setColor(tag)}
                  className={cn(
                    'flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                    color === tag && 'ring-2 ring-focus',
                  )}
                >
                  <span className={cn('size-8 rounded-full', TAG_CLASS[tag].swatch)} />
                </button>
              ))}
            </div>
          </div>
          {scope === 'FAMILY' && (
            <Field label="For" optional>
              {({ id }) => (
                <NativeSelect id={id} value={forUserId} onChange={(e) => setForUserId(e.target.value)}>
                  <option value="">Everyone</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
        </form>
      </FosModalPanel>
    </FosModalOverlay>
  )
}
