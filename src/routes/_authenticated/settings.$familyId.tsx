
import {
  useFamilyJoinRequests,
  useAcceptJoinRequest,
  useDeclineJoinRequest,
  useCreateFamilyInvite,
  useFamilies,
  useFamilyMembers,
  useFamilyTotalSavings,
  useUpdateFamily,
} from '#/hooks/api/use-families'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '#/components/layout/app-shell'
import { Field } from '#/components/app/field'
import { ListPanel } from '#/components/app/list'
import { PageHeader, Panel, Section } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonBlock, SkeletonRows } from '#/components/app/states'
import { ListPagination } from '#/components/ui/list-pagination'
import { PAGE_SIZES, paginateLocal, usePagination } from '#/lib/api/pagination'
import { CategoryManager } from '#/components/common/category-manager'
import { CodeWithCopy, SettingsColumns } from '#/components/settings/settings-layout'
import { Button } from '#/components/ui/button'
import { Form, FormField } from '#/components/ui/form'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { ApiError } from '#/lib/api'
import { CURRENCIES } from '#/lib/currencies'
import { ConvertAmountsOption } from '#/components/settings/convert-amounts-option'
import { useCurrencies } from '#/hooks/api/use-currencies'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { invalidateMoneyViews } from '#/lib/query/invalidate'
import { crossRate } from '#/lib/currency-math'

export const Route = createFileRoute('/_authenticated/settings/$familyId')({
  component: FamilySettingsPage,
})

function isHead(family: { is_manager?: boolean; isManager?: boolean } | undefined) {
  return Boolean(family?.is_manager ?? family?.isManager)
}

function longDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function FamilySettingsPage() {
  const { familyId } = Route.useParams()
  const {
    data: familiesData,
    isLoading: loadingFamilies,
    isError: familiesFailed,
    refetch: refetchFamilies,
  } = useFamilies()
  const navigate = useNavigate()

  const family = familiesData?.items.find((f) => f.id === familyId)
  const isFamilyHead = isHead(family)

  useEffect(() => {
    if (!loadingFamilies && familiesData && !family) {
      toast.error('Family not found')
      navigate({ to: '/families' })
    }
  }, [familiesData, family, loadingFamilies, navigate])

  const allFamilies = (
    <Button variant="outline" asChild>
      <Link to="/families">All families</Link>
    </Button>
  )

  if (loadingFamilies) {
    return (
      <AppShell familyId={familyId}>
        <PageHeader title="Family settings" actions={allFamilies} />
        <div className="max-w-[44rem] space-y-8 sm:space-y-10" aria-hidden>
          <SkeletonBlock className="h-56 w-full" />
          <SkeletonBlock className="h-36 w-full" />
          <SkeletonRows rows={3} />
        </div>
      </AppShell>
    )
  }

  if (familiesFailed) {
    return (
      <AppShell familyId={familyId}>
        <PageHeader title="Family settings" actions={allFamilies} />
        <ErrorState
          title="This family's settings could not be loaded"
          onRetry={() => void refetchFamilies()}
          className="max-w-[44rem]"
        />
      </AppShell>
    )
  }

  const sections = [
    { id: 'details', label: 'Details' },
    { id: 'codes', label: 'Join code' },
    { id: 'members', label: 'Members' },
    ...(isFamilyHead ? [{ id: 'join-requests', label: 'Join requests' }] : []),
    { id: 'categories', label: 'Categories' },
  ]

  return (
    <AppShell familyId={familyId}>
      <PageHeader
        title={family ? `${family.name} settings` : 'Family settings'}
        description={
          isFamilyHead
            ? 'Name, currency, members and the join code.'
            : 'Only the family head can change these. You can see the join code, members and categories.'
        }
        actions={allFamilies}
      />

      {family && (
        <SettingsColumns sections={sections}>
          <div id="details">
            <FamilyDetailsSection family={family} isFamilyHead={isFamilyHead} />
          </div>
          <div id="codes">
            <FamilyCodesSection family={family} />
          </div>
          <div id="members">
            <FamilyMembersSection
              familyId={familyId}
              familyName={family.name}
              isFamilyHead={isFamilyHead}
            />
          </div>
          {isFamilyHead && (
            <div id="join-requests">
              <JoinRequestsInboxSection familyId={familyId} isFamilyHead={isFamilyHead} />
            </div>
          )}
          <div id="categories">
            <CategoryManager scope="FAMILY" familyId={familyId} />
          </div>
        </SettingsColumns>
      )}
    </AppShell>
  )
}

const familyDetailsSchema = z.object({
  name: z.string().min(1, 'Family name is required'),
  currency: z.string().length(3, 'Currency must be exactly 3 characters'),
})

function FamilyDetailsSection({
  family,
  isFamilyHead,
}: {
  family: any
  isFamilyHead: boolean
}) {
  const updateFamily = useUpdateFamily()
  const qc = useQueryClient()
  const { data: user } = useCurrentUser()
  const { items: currencyItems, rates } = useCurrencies()
  const { data: savings } = useFamilyTotalSavings(family.id)
  const [convertAmounts, setConvertAmounts] = useState(true)
  const form = useForm<z.infer<typeof familyDetailsSchema>>({
    resolver: zodResolver(familyDetailsSchema),
    defaultValues: {
      name: family.name,
      currency: family.currency,
    },
  })
  const chosenCurrency = form.watch('currency')

  useEffect(() => {
    form.reset({
      name: family.name,
      currency: family.currency,
    })
    setConvertAmounts(true)
  }, [family, form])

  useEffect(() => {
    setConvertAmounts(true)
  }, [chosenCurrency])

  const onSubmit = form.handleSubmit((values) => {
    const currencyChanged = values.currency !== family.currency
    updateFamily.mutate(
      {
        familyId: family.id,
        body: {
          name: values.name,
          currency: values.currency,
          ...(currencyChanged
            ? {
                convertAmounts:
                  convertAmounts &&
                  (Object.keys(rates).length === 0 ||
                    crossRate(family.currency, values.currency, rates) !== null),
              }
            : {}),
        },
      },
      {
        onSuccess: () => {
          invalidateMoneyViews(qc)
          toast.success('Family settings updated successfully')
        },
        onError: (err: any) => {
          toast.error(err instanceof ApiError ? err.message : 'Failed to update family details')
        },
      }
    )
  })

  const currencyOptions =
    currencyItems.length > 0
      ? currencyItems.map((c) => ({ code: c.code, label: `${c.code} - ${c.name} (${c.symbol})` }))
      : CURRENCIES
  // A family may use a currency this list does not carry; keep it selectable.
  const currencyListed = currencyOptions.some((c) => c.code === family.currency)
  const preferred = user?.personal_currency

  return (
    <Section
      title="Family details"
      description={
        isFamilyHead
          ? 'The name everyone sees and the currency the family ledger is kept in.'
          : undefined
      }
    >
      <Panel>
        <Form {...form}>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field label="Family name" error={fieldState.error?.message}>
                  {({ id, describedBy, invalid }) => (
                    <Input
                      id={id}
                      aria-describedby={describedBy}
                      aria-invalid={invalid}
                      autoComplete="off"
                      {...field}
                      disabled={!isFamilyHead}
                    />
                  )}
                </Field>
              )}
            />
            <FormField
              control={form.control}
              name="currency"
              render={({ field, fieldState }) => (
                <Field label="Currency" error={fieldState.error?.message}>
                  {({ id, describedBy, invalid }) => (
                    <NativeSelect
                      id={id}
                      aria-describedby={describedBy}
                      aria-invalid={invalid}
                      {...field}
                      disabled={!isFamilyHead}
                    >
                      {!currencyListed && family.currency && (
                        <option value={family.currency}>{family.currency}</option>
                      )}
                      {currencyOptions.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
              )}
            />
            {isFamilyHead && chosenCurrency !== family.currency && (
              <ConvertAmountsOption
                from={family.currency}
                to={chosenCurrency}
                sample={savings?.totalSavings == null ? null : Number(savings.totalSavings)}
                checked={convertAmounts}
                onCheckedChange={setConvertAmounts}
              />
            )}
            {preferred && family.currency && preferred !== family.currency && (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                You see amounts in {preferred} because that is your preferred currency.{' '}
                <Link to="/profile" className="font-medium text-brand underline underline-offset-4">
                  Change it on your profile
                </Link>
                .
              </p>
            )}
            {isFamilyHead && (
              <div className="form-actions sm:col-span-2">
                <Button type="submit" disabled={updateFamily.isPending}>
                  {updateFamily.isPending && <Loader2Icon className="motion-safe:animate-spin" aria-hidden />}
                  Save changes
                </Button>
              </div>
            )}
          </form>
        </Form>
      </Panel>
    </Section>
  )
}

function FamilyMembersSection({
  familyId,
  familyName,
  isFamilyHead,
}: {
  familyId: string
  familyName: string
  isFamilyHead: boolean
}) {
  const {
    data: membersData,
    isLoading: loadingMembers,
    isError,
    error,
    refetch,
  } = useFamilyMembers(familyId)
  const members = membersData?.items ?? []
  const pg = usePagination()
  const paged = paginateLocal(members, pg.page, pg.pageSize)

  return (
    <Section
      title="Members"
      description={
        isFamilyHead
          ? `Everyone who belongs to ${familyName}.`
          : `Everyone who belongs to ${familyName}. Only the family head can invite or add members.`
      }
      action={
        <FamilyInviteSection
          familyId={familyId}
          familyName={familyName}
          isFamilyHead={isFamilyHead}
        />
      }
    >
      {loadingMembers ? (
        <SkeletonRows rows={2} />
      ) : isError ? (
        <ErrorState title="The members could not be loaded" onRetry={() => void refetch()}>
          {error instanceof ApiError ? error.message : undefined}
        </ErrorState>
      ) : members.length === 0 ? (
        <EmptyState title="No members yet">
          People appear here once they accept an invite or you accept their join request.
        </EmptyState>
      ) : (
        <Panel padded={false}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">Role</th>
                <th scope="col" className="max-sm:hidden">Joined</th>
              </tr>
            </thead>
            <tbody>
              {paged.items.map((m) => (
                <tr key={m.id}>
                  <td className="w-full max-w-0">
                    <span className="block truncate font-medium">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.email}</span>
                    <span className="block truncate text-xs text-muted-foreground sm:hidden">
                      Joined {longDate(m.joinedAt)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {m.isFamilyManager ? 'Family head' : 'Member'}
                  </td>
                  <td className="whitespace-nowrap text-muted-foreground max-sm:hidden">
                    {longDate(m.joinedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <LocalPageBar pg={pg} paged={paged} />
    </Section>
  )
}

const inviteSchema = z.object({
  email: z.string().email('Enter a valid email address'),
})

const INVITE_FORM_ID = 'invite-member-form'

/** The "Invite member" button and its dialog. Renders nothing for members who are not the head. */
function FamilyInviteSection({
  familyId,
  familyName,
  isFamilyHead,
}: {
  familyId: string
  familyName: string
  isFamilyHead: boolean
}) {
  const invite = useCreateFamilyInvite(familyId)
  const [open, setOpen] = useState(false)
  const form = useForm<z.infer<typeof inviteSchema>>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = form.handleSubmit((values) => {
    invite.mutate(values.email, {
      onSuccess: (res: any) => {
        toast.success(res.message ?? 'Invitation created')
        form.reset()
        setOpen(false)
      },
      onError: (err: any) => {
        toast.error(err instanceof ApiError ? err.message : 'Invite failed')
      },
    })
  })

  if (!isFamilyHead) return null

  const close = () => {
    setOpen(false)
    form.reset()
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Invite member
      </Button>
      {open && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Invite a member"
            description={`Invite someone to join ${familyName} by their email address.`}
            onClose={close}
            footer={
              <>
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" form={INVITE_FORM_ID} disabled={invite.isPending}>
                  {invite.isPending && <Loader2Icon className="motion-safe:animate-spin" aria-hidden />}
                  Send invite
                </Button>
              </>
            }
          >
            <Form {...form}>
              <form id={INVITE_FORM_ID} onSubmit={onSubmit}>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <Field label="Email address" error={fieldState.error?.message}>
                      {({ id, describedBy, invalid }) => (
                        <Input
                          id={id}
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          type="email"
                          inputMode="email"
                          autoComplete="off"
                          placeholder="name@example.com"
                          {...field}
                        />
                      )}
                    </Field>
                  )}
                />
              </form>
            </Form>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </>
  )
}

function FamilyCodesSection({ family }: { family: any; isFamilyHead?: boolean }) {
  const [copiedMember, setCopiedMember] = useState(false)

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedMember(true)
    setTimeout(() => setCopiedMember(false), 2000)
    toast.success('Code copied to clipboard')
  }

  const memberCode = family.membership_code || family.membershipCode || ''

  return (
    <Section title="Join code" description="Share it with a person so they can ask to join this family.">
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="min-w-0 text-sm text-muted-foreground">
            They enter it to ask to become a member of this family.
          </p>
          <CodeWithCopy
            code={memberCode}
            label="join code"
            copied={copiedMember}
            onCopy={() => copyCode(memberCode)}
            className="max-sm:justify-between"
          />
        </div>
      </Panel>
    </Section>
  )
}

function JoinRequestsInboxSection({ familyId, isFamilyHead }: { familyId: string; isFamilyHead: boolean }) {
  const { data, isLoading, isError, refetch } = useFamilyJoinRequests(familyId, isFamilyHead)
  const acceptReq = useAcceptJoinRequest(familyId)
  const declineReq = useDeclineJoinRequest(familyId)
  const pg = usePagination()

  if (!isFamilyHead) return null

  const items = data?.items ?? []
  const paged = paginateLocal(items, pg.page, pg.pageSize)

  return (
    <Section
      title="Join requests"
      description={
        items.length > 0
          ? `${items.length} waiting for your answer.`
          : 'People who entered your join code and are waiting for your answer.'
      }
    >
      {isLoading && <SkeletonRows rows={2} />}
      {!isLoading && isError && (
        <ErrorState title="The join requests could not be loaded" onRetry={() => void refetch()} />
      )}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState title="No join requests">
          Give someone the join code above. When they enter it, their request shows up here for you
          to accept or decline.
        </EmptyState>
      )}
      {!isLoading && !isError && items.length > 0 && (
        <ListPanel>
          {paged.items.map((req) => (
            <li
              key={req.id}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{req.userName}</p>
                <p className="truncate text-xs text-muted-foreground">{req.userEmail}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Requested {longDate(req.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 max-sm:[&>*]:flex-1">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={declineReq.isPending}
                  onClick={() => {
                    declineReq.mutate(req.id, {
                      onSuccess: () => toast.success(`Declined ${req.userName}`),
                      onError: (err: any) => toast.error(err?.message || 'Could not decline request'),
                    })
                  }}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={acceptReq.isPending}
                  onClick={() => {
                    acceptReq.mutate(req.id, {
                      onSuccess: () => toast.success(`Accepted ${req.userName}`),
                      onError: (err: any) => toast.error(err?.message || 'Could not accept request'),
                    })
                  }}
                >
                  Accept
                </Button>
              </div>
            </li>
          ))}
        </ListPanel>
      )}
      <LocalPageBar pg={pg} paged={paged} />
    </Section>
  )
}

function LocalPageBar({
  pg,
  paged,
}: {
  pg: ReturnType<typeof usePagination>
  paged: { total: number; totalPages: number }
}) {
  // A list that fits the smallest page has nothing to page through.
  if (paged.total <= PAGE_SIZES[0]) return null
  return (
    <ListPagination
      page={pg.page}
      pageSize={pg.pageSize}
      total={paged.total}
      totalPages={paged.totalPages}
      onPageChange={pg.setPage}
      onPageSizeChange={pg.setPageSize}
    />
  )
}
