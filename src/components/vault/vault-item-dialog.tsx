import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '#/components/app/field'
import { CategoryPicker } from '#/components/common/category-picker'
import { DocumentUploader } from '#/components/common/document-uploader'
import { Button } from '#/components/ui/button'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { Textarea } from '#/components/ui/textarea'
import { useVaultMutations, type VaultFolder, type VaultItem, type VaultKind, type VaultScope } from './vault-api'

export function VaultItemDialog({
  kind,
  scope,
  familyId,
  item,
  folders,
  defaultFolderId,
  members,
  token,
  onClose,
}: {
  kind: VaultKind
  scope: VaultScope
  familyId?: string
  item?: VaultItem
  folders: VaultFolder[]
  defaultFolderId?: string | null
  members: { id: string; name: string }[]
  token: string | null
  onClose: () => void
}) {
  const mutations = useVaultMutations(token)
  const [title, setTitle] = useState(item?.title ?? '')
  const [username, setUsername] = useState(item?.username ?? '')
  const [secret, setSecret] = useState(item?.secret ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(item?.categoryId ?? null)
  const [folderId, setFolderId] = useState(item?.folderId ?? defaultFolderId ?? '')
  const [forUserId, setForUserId] = useState(item?.forUserId ?? '')
  const [documentId, setDocumentId] = useState<string | null>(item?.documentId ?? null)
  const [show, setShow] = useState(false)
  const password = kind === 'PASSWORD'

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      scope,
      familyId: scope === 'FAMILY' ? familyId : undefined,
      kind,
      title: title.trim(),
      username: password ? username.trim() || null : null,
      secret: password ? secret : null,
      notes: notes.trim() || null,
      categoryId,
      folderId: folderId || null,
      documentId,
      forPartyType: scope === 'PERSONAL' ? 'SELF' : forUserId ? 'MEMBER' : 'FAMILY',
      forUserId: scope === 'FAMILY' && forUserId ? forUserId : null,
      isProtected: item?.isProtected ?? true,
    }
    try {
      if (item) await mutations.updateItem.mutateAsync({ id: item.id, body })
      else await mutations.createItem.mutateAsync(body)
      toast.success(item ? 'Saved' : password ? 'Password added' : 'Document added')
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save')
    }
  }

  return (
    <FosModalOverlay>
      <FosModalPanel
        title={item ? (password ? 'Edit password' : 'Edit document') : password ? 'Add password' : 'Add document'}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="vault-item-form">
              Save
            </Button>
          </>
        }
      >
        <form id="vault-item-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          <Field label={password ? 'Service' : 'Title'}>
            {({ id }) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} required />}
          </Field>
          {password && (
            <>
              <Field label="Username or email" optional>
                {({ id }) => <Input id={id} value={username} onChange={(e) => setUsername(e.target.value)} />}
              </Field>
              <Field label="Password">
                {({ id }) => (
                  <div className="flex gap-2">
                    <Input id={id} type={show ? 'text' : 'password'} value={secret} onChange={(e) => setSecret(e.target.value)} required={!item} />
                    <Button type="button" variant="outline" onClick={() => setShow((value) => !value)}>
                      {show ? 'Hide' : 'Show'}
                    </Button>
                  </div>
                )}
              </Field>
            </>
          )}
          {!password && (
            <DocumentUploader
              documentId={documentId}
              onDocumentChange={(id) => setDocumentId(id)}
              familyId={familyId}
              isPersonal={scope === 'PERSONAL'}
              label="File"
            />
          )}
          <Field label="Notes" optional>
            {({ id }) => <Textarea id={id} value={notes} maxLength={5000} onChange={(e) => setNotes(e.target.value)} />}
          </Field>
          <CategoryPicker
            scope={scope}
            categoryType={password ? 'VAULT_PASSWORD' : 'VAULT_DOCUMENT'}
            familyId={scope === 'FAMILY' ? familyId : undefined}
            value={categoryId}
            onSelect={(cat) => setCategoryId(cat?.id ?? null)}
          />
          <Field label="Folder" optional>
            {({ id }) => (
              <NativeSelect id={id} value={folderId} onChange={(e) => setFolderId(e.target.value)}>
                <option value="">No folder</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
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
