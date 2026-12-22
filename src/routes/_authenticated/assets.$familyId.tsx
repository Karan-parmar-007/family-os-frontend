import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { AppShell } from "#/components/layout/app-shell"
import { AmountHint } from "#/components/app/amount-hint"
import { Field } from "#/components/app/field"
import { Money } from "#/components/app/money"
import { PageHeader, Panel } from "#/components/app/page"
import { Stat, StatRow } from "#/components/app/stat"
import { EmptyState, ErrorState, SkeletonRows, SkeletonStats } from "#/components/app/states"
import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import { FosModalOverlay, FosModalPanel } from "#/components/ui/fos-modal"
import { Input } from "#/components/ui/input"
import { NativeSelect } from "#/components/ui/native-select"
import { DocumentUploader } from "#/components/common/document-uploader"
import { CategoryManageButton } from "#/components/common/category-manager"
import { CategoryPicker } from "#/components/common/category-picker"
import { LetEveryoneEditSection } from "#/components/forms/let-everyone-edit-section"
import { PageBar } from "#/components/ui/list-pagination"
import { usePagination } from "#/lib/api/pagination"
import { useFamilyMembers } from "#/hooks/api/use-families"
import { useAssets, useCreateAsset, useDeleteAsset, useUpdateAsset } from "#/hooks/api/use-assets"
import { useScope } from "#/hooks/use-scope"
import { ApiError, documentsApi } from "#/lib/api"
import type { AssetSummary } from "#/lib/api/types"
import { toast } from "sonner"
import { MoreVerticalIcon, PaperclipIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { requireFamilyAccess } from '#/lib/auth/family-access'

interface Search {
  scope?: string
}

/** The list also returns how many units are held; the shared type does not name those fields yet. */
type AssetRow = AssetSummary & {
  quantity?: number | string | null
  quantityLabel?: string | null
}

export const Route = createFileRoute("/_authenticated/assets/$familyId")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    scope: typeof search.scope === "string" ? search.scope : undefined,
  }),
  beforeLoad: ({ params }) => requireFamilyAccess(params.familyId),
  component: AssetsPage,
})

/** A calendar date as written, whatever the time zone: "14 Mar 2021". */
function longDate(value: string) {
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return String(value).slice(0, 10)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

/** "62 grams" when the asset is held in units; nothing for a single item. */
function quantityText(asset: AssetRow) {
  const quantity = Number(asset.quantity)
  if (!Number.isFinite(quantity) || quantity <= 0) return null
  if (!asset.quantityLabel && quantity === 1) return null
  const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(quantity)
  return asset.quantityLabel ? `${amount} ${asset.quantityLabel}` : `Quantity ${amount}`
}

function AssetsPage() {
  const { familyId } = Route.useParams()
  const { scope } = useScope()
  const paging = usePagination([familyId, scope.kind])
  const { data, isLoading, isError, error, refetch } = useAssets(familyId, scope, paging.page, paging.pageSize)
  const createAsset = useCreateAsset(familyId, scope)
  const updateAsset = useUpdateAsset(familyId, scope)
  const deleteAsset = useDeleteAsset(familyId, scope)
  const { data: membersData } = useFamilyMembers(familyId || "")
  const members = membersData?.items || []

  // Create state
  const [open, setOpen] = useState(false)
  const [assetName, setAssetName] = useState("")
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [letEveryoneEdit, setLetEveryoneEdit] = useState(false)
  const [value, setValue] = useState("")
  const [notes, setNotes] = useState("")
  const [acquiredOn, setAcquiredOn] = useState("")
  const [inSomeoneName, setInSomeoneName] = useState("FAMILY")
  const [documentId, setDocumentId] = useState<string | null>(null)
  const [documentName, setDocumentName] = useState<string | null>(null)

  // Edit state
  const [editOpen, setEditOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState<AssetSummary | null>(null)
  const [editName, setEditName] = useState("")
  const [editType, setEditType] = useState("OTHER")
  const [editValue, setEditValue] = useState("")
  const [editNotes, setEditNotes] = useState("")

  // The asset waiting for a delete confirmation.
  const [deleting, setDeleting] = useState<AssetSummary | null>(null)

  const startCreate = () => {
    setAssetName("")
    setCategoryId(null)
    setLetEveryoneEdit(false)
    setValue("")
    setNotes("")
    setAcquiredOn("")
    setInSomeoneName("FAMILY")
    setDocumentId(null)
    setDocumentName(null)
    setOpen(true)
  }

  const startEdit = (asset: AssetSummary) => {
    setEditingAsset(asset)
    setEditName(asset.assetName || "")
    setEditType(asset.categoryId || asset.type || "OTHER")
    setEditValue(String(asset.value ?? ""))
    setEditNotes(asset.notes || "")
    setEditOpen(true)
  }

  const submitCreate = () => {
    const parsedValue = Number(value || 0)
    if (!assetName.trim() || parsedValue < 0) {
      toast.error("Enter valid asset name and value.")
      return
    }
    createAsset.mutate(
      {
        asset_name: assetName.trim(),
        type: "OTHER",
        category_id: categoryId,
        let_everyone_edit: scope.kind === "family" ? letEveryoneEdit : false,
        value: parsedValue,
        notes: notes.trim() || undefined,
        acquired_on: acquiredOn || undefined,
        document_id: documentId || undefined,
        in_someone_name: inSomeoneName && inSomeoneName !== "FAMILY" ? inSomeoneName : undefined,
        is_personal: scope.kind === "personal",
      },
      {
        onSuccess: () => {
          toast.success("Asset created")
          setOpen(false)
          setAssetName("")
          setCategoryId(null)
          setLetEveryoneEdit(false)
          setValue("")
          setNotes("")
          setAcquiredOn("")
          setInSomeoneName("FAMILY")
          setDocumentId(null)
          setDocumentName(null)
        },
        onError: (err) => toast.error(err instanceof ApiError ? err.message : "Failed to create asset"),
      },
    )
  }

  const submitEdit = () => {
    if (!editingAsset) return
    const parsedValue = Number(editValue || 0)
    if (!editName.trim() || parsedValue < 0) {
      toast.error("Enter valid asset name and value.")
      return
    }
    updateAsset.mutate(
      {
        assetId: editingAsset.id,
        body: {
          asset_name: editName.trim(),
          value: parsedValue,
          category_id: editType && editType !== "OTHER" ? editType : undefined,
          notes: editNotes.trim() || undefined,
        } as any,
      },
      {
        onSuccess: () => {
          toast.success("Asset updated")
          setEditOpen(false)
          setEditingAsset(null)
        },
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Failed to update asset"),
      },
    )
  }

  const confirmDelete = () => {
    if (!deleting) return
    deleteAsset.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Asset deleted")
        setDeleting(null)
      },
      onError: (err) =>
        toast.error(err instanceof ApiError ? err.message : "Failed to delete asset"),
    })
  }

  const getDocUrl = (docId: string) => {
    if (scope.kind === "personal") {
      return documentsApi.userContentUrl(docId)
    }
    return documentsApi.contentUrl(familyId, docId)
  }

  const getMemberName = (id?: string | null) => {
    if (!id || id === "FAMILY") return null
    const m = members.find((item) => item.id === id)
    return m ? m.name : null
  }

  const items: AssetRow[] = data?.items ?? []
  const isPersonal = scope.kind === "personal"

  return (
    <AppShell familyId={familyId}>
      <PageHeader
        title={isPersonal ? "Personal assets" : "Family assets"}
        description={
          isPersonal
            ? "Property, vehicles, gold, funds and other things you own, with what they are worth."
            : "Property, vehicles, gold, funds and other things the household owns, with what they are worth."
        }
        actions={
          <>
            <CategoryManageButton
              scope={isPersonal ? "PERSONAL" : "FAMILY"}
              familyId={isPersonal ? undefined : familyId}
              types={["ASSET"]}
            />
            <Button onClick={startCreate}>Add asset</Button>
          </>
        }
      />

      <div className="space-y-6 sm:space-y-8">
        {isLoading && (
          <>
            <SkeletonStats count={2} />
            <SkeletonRows rows={5} />
          </>
        )}

        {isError && (
          <ErrorState title="The assets could not be loaded" onRetry={() => void refetch()}>
            {error instanceof ApiError ? error.message : undefined}
          </ErrorState>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="No assets recorded yet"
            action={
              <Button variant="outline" onClick={() => setOpen(true)}>
                Add asset
              </Button>
            }
          >
            Add a home, a vehicle, gold or a fund with its value, and attach the deed or invoice if
            you have one.
          </EmptyState>
        )}

        {items.length > 0 && (
          <>
            {/* On a phone the total keeps the width it needs; the count takes what is left. */}
            <StatRow className={data?.totalValue != null ? "max-sm:grid-cols-[minmax(0,1fr)_auto]" : undefined}>
              {data?.totalValue != null && (
                <Stat label="Total value" value={<Money value={Number(data.totalValue)} />} />
              )}
              <Stat label="Assets" value={data?.total ?? items.length} />
            </StatRow>

            <div>
              <Panel padded={false}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Asset</th>
                      <th scope="col" className="max-sm:hidden">Category</th>
                      <th scope="col" className="max-sm:hidden">Acquired</th>
                      <th scope="col" className="num">Value</th>
                      <th scope="col" className="max-sm:!px-0">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((asset) => {
                      const assignedName = getMemberName(asset.inSomeoneName)
                      const quantity = quantityText(asset)
                      const acquired = asset.acquiredOn ? longDate(asset.acquiredOn) : null
                      const detail = [quantity, assignedName ? `Owned by ${assignedName}` : null]
                        .filter(Boolean)
                        .join(", ")
                      return (
                        <tr key={asset.id}>
                          <td className="w-full max-w-0">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="truncate font-medium">{asset.assetName}</span>
                              {asset.isPersonal && !isPersonal && (
                                <span className="shrink-0 rounded-[6px] bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">
                                  Personal
                                </span>
                              )}
                            </span>
                            <span className="block break-words text-xs text-muted-foreground sm:hidden">
                              {[asset.type, acquired ? `acquired ${acquired}` : null]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                            {detail && (
                              <span className="block truncate text-xs text-muted-foreground">
                                {detail}
                              </span>
                            )}
                            {asset.notes && (
                              <span className="block break-words text-xs text-muted-foreground">
                                {asset.notes}
                              </span>
                            )}
                            {asset.documentId && (
                              <a
                                href={getDocUrl(asset.documentId)}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-brand underline underline-offset-4 max-sm:hidden"
                              >
                                <PaperclipIcon className="size-3" aria-hidden />
                                View document
                              </a>
                            )}
                          </td>
                          <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                            {asset.type}
                          </td>
                          <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                            {acquired ?? <span className="sr-only">Not recorded</span>}
                          </td>
                          <td className="num max-sm:!pr-1">
                            <Money value={Number(asset.value)} currency={asset.currency} className="font-medium" />
                          </td>
                          <td className="whitespace-nowrap max-sm:!pl-0 max-sm:!pr-1 sm:!py-1.5">
                            {/* A mouse gets both actions in the row; a phone gets one menu so the name keeps its room. */}
                            <span className="flex justify-end max-sm:hidden">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${asset.assetName}`}
                                onClick={() => startEdit(asset)}
                              >
                                <PencilIcon aria-hidden />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${asset.assetName}`}
                                onClick={() => setDeleting(asset)}
                              >
                                <Trash2Icon aria-hidden />
                              </Button>
                            </span>
                            <span className="sm:hidden">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Actions for ${asset.assetName}`}
                                  >
                                    <MoreVerticalIcon aria-hidden />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onSelect={() => startEdit(asset)}>
                                    <PencilIcon aria-hidden /> Edit
                                  </DropdownMenuItem>
                                  {asset.documentId && (
                                    <DropdownMenuItem asChild>
                                      <a href={getDocUrl(asset.documentId)} target="_blank" rel="noreferrer">
                                        <PaperclipIcon aria-hidden /> View document
                                      </a>
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(asset)}>
                                    <Trash2Icon aria-hidden /> Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </Panel>
              <PageBar state={paging} data={data} />
            </div>
          </>
        )}
      </div>

      {open && (
        <FosModalOverlay>
          <FosModalPanel
            title="Add asset"
            description="Something you own and what it is worth today."
            onClose={() => setOpen(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={submitCreate} disabled={createAsset.isPending}>
                  Save asset
                </Button>
              </>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Asset name" className="sm:col-span-2">
                {({ id }) => (
                  <Input
                    id={id}
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Flat in Andheri, Honda City, gold"
                  />
                )}
              </Field>

              <Field label="Estimated value" help={<AmountHint value={value} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="0.00"
                    className="fig"
                  />
                )}
              </Field>

              <Field label="Acquired on" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    type="date"
                    value={acquiredOn}
                    onChange={(e) => setAcquiredOn(e.target.value)}
                  />
                )}
              </Field>

              {scope.kind !== "personal" && (
                <Field label="Owner" className="sm:col-span-2">
                  {({ id }) => (
                    <NativeSelect
                      id={id}
                      value={inSomeoneName}
                      onChange={(e) => setInSomeoneName(e.target.value)}
                    >
                      <option value="FAMILY">Entire household</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
              )}

              <CategoryPicker
                scope={scope.kind === "personal" ? "PERSONAL" : "FAMILY"}
                categoryType="ASSET"
                familyId={familyId}
                value={categoryId}
                onSelect={(cat) => setCategoryId(cat?.id ?? null)}
                label="Category"
                className="sm:col-span-2"
              />

              <Field label="Notes" optional className="sm:col-span-2">
                {({ id }) => (
                  <Input
                    id={id}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Model, serial or deed registration number"
                  />
                )}
              </Field>

              <DocumentUploader
                documentId={documentId}
                documentName={documentName}
                onDocumentChange={(id, name) => {
                  setDocumentId(id)
                  setDocumentName(name ?? null)
                }}
                familyId={familyId}
                isPersonal={scope.kind === "personal"}
                label="Deed, invoice or valuation"
                hint="Attach deed, bill, or valuation certificate"
                className="sm:col-span-2"
              />

              {scope.kind === "family" && (
                <div className="sm:col-span-2">
                  <LetEveryoneEditSection
                    allowed
                    checked={letEveryoneEdit}
                    onCheckedChange={setLetEveryoneEdit}
                    allowedDescription="On: any family member can change it. Off: only you and the family head."
                  />
                </div>
              )}
            </div>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {editOpen && (
        <FosModalOverlay>
          <FosModalPanel
            title="Edit asset"
            description="Update the details or the value of this asset."
            onClose={() => setEditOpen(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={submitEdit} disabled={updateAsset.isPending}>
                  Save changes
                </Button>
              </>
            }
          >
            <div className="grid gap-4">
              <Field label="Asset name">
                {({ id }) => (
                  <Input
                    id={id}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Asset name"
                  />
                )}
              </Field>

              <Field label="Estimated value" help={<AmountHint value={editValue} currency={editingAsset?.currency} />}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    placeholder="0.00"
                    className="fig"
                  />
                )}
              </Field>

              <CategoryPicker
                scope={scope.kind === "personal" ? "PERSONAL" : "FAMILY"}
                categoryType="ASSET"
                familyId={familyId}
                value={editType}
                onSelect={(cat) => setEditType(cat?.id ?? "")}
                label="Category"
              />

              <Field label="Notes" optional>
                {({ id }) => (
                  <Input
                    id={id}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Model, serial or deed registration number"
                  />
                )}
              </Field>
            </div>
          </FosModalPanel>
        </FosModalOverlay>
      )}

      {deleting && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Delete this asset?"
            onClose={() => setDeleting(null)}
            footer={
              <>
                <Button variant="outline" onClick={() => setDeleting(null)}>
                  Keep asset
                </Button>
                <Button variant="destructive" onClick={confirmDelete} disabled={deleteAsset.isPending}>
                  Delete asset
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{deleting.assetName}</span> and its value
              will be removed from the list. This cannot be undone.
            </p>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </AppShell>
  )
}
