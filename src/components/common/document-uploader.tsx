import { useId, useRef, useState } from 'react'
import { ExternalLinkIcon, FileTextIcon, Loader2Icon, UploadIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { documentsApi } from '#/lib/api/endpoints/documents'
import { cn } from '#/lib/utils'

export interface DocumentUploaderProps {
  documentId?: string | null
  documentName?: string | null
  onDocumentChange: (documentId: string | null, filename?: string | null) => void
  familyId?: string
  isPersonal?: boolean
  label?: string
  hint?: string
  className?: string
}

export function DocumentUploader({
  documentId,
  documentName,
  onDocumentChange,
  familyId,
  isPersonal = false,
  label = 'Document',
  hint = 'A receipt, bill, contract or policy. PDF or image, up to 25 MB.',
  className = '',
}: DocumentUploaderProps) {
  const [uploading, setUploading] = useState(false)
  const [attachedName, setAttachedName] = useState<string | null>(documentName || null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const labelId = useId()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File exceeds maximum allowed size of 25MB')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setUploading(true)
    try {
      let res
      if (isPersonal || !familyId) {
        res = await documentsApi.uploadUser(file)
      } else {
        res = await documentsApi.uploadFamily(familyId, file)
      }

      const doc = res.document
      setAttachedName(doc.filename || file.name)
      onDocumentChange(doc.id, doc.filename || file.name)
      toast.success('Document attached successfully')
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload document')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRemove = () => {
    setAttachedName(null)
    onDocumentChange(null, null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const getDocumentViewUrl = () => {
    if (!documentId) return null
    if (isPersonal || !familyId) {
      return documentsApi.userContentUrl(documentId)
    }
    return documentsApi.contentUrl(familyId, documentId)
  }

  const viewUrl = getDocumentViewUrl()

  return (
    <div role="group" aria-labelledby={labelId} className={cn('min-w-0', className)}>
      <p id={labelId} className="mb-1.5 text-sm font-medium text-foreground">
        {label}
      </p>

      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt"
        className="hidden"
        tabIndex={-1}
        aria-hidden
      />

      {documentId ? (
        <div className="flex items-center gap-1 rounded-[6px] border border-input bg-cotton py-1 pl-3 pr-1">
          <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="ml-2 min-w-0 flex-1 py-1">
            <p className="truncate text-sm font-medium text-foreground">{attachedName || 'Attached document'}</p>
            <p className="text-xs text-muted-foreground">Attached and encrypted</p>
          </div>
          {viewUrl && (
            <Button asChild variant="ghost" size="icon" className="text-muted-foreground">
              <a href={viewUrl} target="_blank" rel="noreferrer" aria-label="Open the document in a new tab">
                <ExternalLinkIcon aria-hidden />
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRemove}
            aria-label="Remove the attachment"
            className="text-muted-foreground"
          >
            <XIcon aria-hidden />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          aria-busy={uploading}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[6px] border border-dashed border-input px-4 py-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-55"
        >
          {uploading ? (
            <>
              <Loader2Icon className="size-4 animate-spin" aria-hidden />
              <span>Uploading…</span>
            </>
          ) : (
            <>
              <UploadIcon className="size-4" aria-hidden />
              <span>Attach a file</span>
            </>
          )}
        </button>
      )}

      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
