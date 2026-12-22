import { useEffect, useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronRightIcon, Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '#/components/layout/app-shell'
import { Field } from '#/components/app/field'
import { ListPanel, ListRow } from '#/components/app/list'
import { PageHeader } from '#/components/app/page'
import { EmptyState, ErrorState, SkeletonRows } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { Form, FormField } from '#/components/ui/form'
import { FosModalOverlay, FosModalPanel } from '#/components/ui/fos-modal'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { useCreateFamily, useFamilies, useSubmitJoinRequest } from '#/hooks/api/use-families'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { useCurrencies } from '#/hooks/api/use-currencies'
import { ApiError } from '#/lib/api'

export const Route = createFileRoute('/_authenticated/families')({
  component: FamiliesPage,
})

interface CreateFamilyFormValues {
  name: string
  currency: string
  originAmount: number
}

interface JoinFamilyFormValues {
  membershipCode: string
}

const createSchema = z.object({
  name: z.string().trim().min(2, 'Give your family a name'),
  currency: z.string().min(3).max(3),
  originAmount: z.coerce.number().min(1, 'The opening balance must be at least 1'),
})

const joinSchema = z.object({
  membershipCode: z.string().trim().length(8, 'A join code is exactly 8 digits'),
})

const FALLBACK_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
]

const CREATE_FORM_ID = 'create-family-form'
const JOIN_FORM_ID = 'join-family-form'

function FamiliesPage() {
  const navigate = useNavigate()
  const { data: user } = useCurrentUser()
  const { data, isLoading, isError, refetch } = useFamilies()
  const createFamily = useCreateFamily()
  const submitJoin = useSubmitJoinRequest()
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)

  const { items: currencyItems } = useCurrencies()

  const currencyOptions = useMemo(() => {
    if (currencyItems.length > 0) {
      return currencyItems.filter((c) => c.isActive !== false)
    }
    return FALLBACK_CURRENCIES
  }, [currencyItems])

  const membershipCount = data?.membershipCount ?? data?.items.length ?? 0
  const maxMemberships = data?.maxFamilyMemberships ?? 2
  const isAtCap = membershipCount >= maxMemberships

  const defaultCurrency = user?.preferred_currency || 'USD'

  const createForm = useForm<CreateFamilyFormValues>({
    resolver: zodResolver(createSchema) as any,
    defaultValues: { name: '', currency: defaultCurrency, originAmount: 100 },
  })

  useEffect(() => {
    if (user?.preferred_currency && !createForm.getValues('name')) {
      createForm.setValue('currency', user.preferred_currency)
    }
  }, [user?.preferred_currency, createForm])

  const joinForm = useForm<JoinFamilyFormValues>({
    resolver: zodResolver(joinSchema) as any,
    defaultValues: { membershipCode: '' },
  })

  const onCreate = createForm.handleSubmit((values) => {
    createFamily.mutate(
      {
        name: values.name,
        currency: values.currency,
        timezone: 'Asia/Kolkata',
        originAmount: values.originAmount,
      },
      {
        onSuccess: (res) => {
          toast.success(`"${res.name}" created`)
          setCreateOpen(false)
          createForm.reset({ name: '', currency: defaultCurrency, originAmount: 100 })
          navigate({ to: '/dashboard/$familyId', params: { familyId: res.id } })
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError
              ? error.message
              : 'Could not create family',
          ),
      },
    )
  })

  const onJoin = joinForm.handleSubmit((values) => {
    submitJoin.mutate(values.membershipCode, {
      onSuccess: () => {
        toast.success('Join request sent. The family head needs to accept it.')
        setJoinOpen(false)
        joinForm.reset()
      },
      onError: (error) =>
        toast.error(
          error instanceof ApiError
            ? error.message
            : 'Could not submit join request',
        ),
    })
  })

  const families = data?.items ?? []
  const loaded = !isLoading && !isError
  const hasFamilies = loaded && families.length > 0

  const joinButton = (
    <Button variant="outline" onClick={() => setJoinOpen(true)}>
      Join with a code
    </Button>
  )
  const createButton = !isAtCap && (
    <Button onClick={() => setCreateOpen(true)}>Create a family</Button>
  )

  return (
    <AppShell>
      <PageHeader
        title="Families"
        description={
          hasFamilies
            ? `Open a family to work in it. You are in ${membershipCount} of ${maxMemberships} families.`
            : undefined
        }
        actions={
          hasFamilies ? (
            <>
              {joinButton}
              {createButton}
            </>
          ) : undefined
        }
      />

      {isLoading && <SkeletonRows rows={2} />}

      {isError && (
        <ErrorState title="Your families could not be loaded" onRetry={() => void refetch()} />
      )}

      {loaded && families.length === 0 && (
        <EmptyState
          title="You are not in a family yet"
          action={
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              {joinButton}
              {createButton}
            </div>
          }
        >
          A family is one household&apos;s shared ledger: create yours and invite the others, or
          join theirs with the 8-digit code they give you.
        </EmptyState>
      )}

      {hasFamilies && (
        <ListPanel>
          {families.map((family) => {
            const isHead = family.is_manager || family.isManager
            return (
              <ListRow
                key={family.id}
                className="pr-0"
                onClick={() =>
                  navigate({
                    to: '/dashboard/$familyId',
                    params: { familyId: family.id },
                  })
                }
                title={family.name}
                meta={
                  <>
                    <span>{family.currency}</span>
                    {family.timezone && <span>{family.timezone}</span>}
                  </>
                }
                value={
                  <span className="flex items-center gap-2 font-normal text-muted-foreground">
                    {isHead ? 'Family head' : 'Member'}
                    <ChevronRightIcon className="size-4" aria-hidden />
                  </span>
                }
              />
            )
          })}
        </ListPanel>
      )}

      {hasFamilies && isAtCap && (
        <p className="mt-3 text-sm text-muted-foreground">
          You have reached your limit of {maxMemberships} families, so you cannot create another.
          Ask a platform operator to raise it.
        </p>
      )}

      {joinOpen && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Join a family"
            description="Enter the 8-digit join code the family head gave you. They accept the request before you get in."
            onClose={() => setJoinOpen(false)}
            footer={
              <>
                <Button type="button" variant="outline" onClick={() => setJoinOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form={JOIN_FORM_ID} disabled={submitJoin.isPending}>
                  {submitJoin.isPending && <Loader2Icon className="animate-spin" aria-hidden />}
                  Send request
                </Button>
              </>
            }
          >
            <Form {...joinForm}>
              <form id={JOIN_FORM_ID} onSubmit={onJoin}>
                <FormField
                  control={joinForm.control}
                  name="membershipCode"
                  render={({ field, fieldState }) => (
                    <Field label="Join code" error={fieldState.error?.message}>
                      {({ id, describedBy, invalid }) => (
                        <Input
                          id={id}
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          maxLength={8}
                          inputMode="numeric"
                          autoComplete="off"
                          className="code"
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

      {createOpen && (
        <FosModalOverlay>
          <FosModalPanel
            size="sm"
            title="Create a family"
            description="A shared ledger for one household. You will be its family head."
            onClose={() => setCreateOpen(false)}
            footer={
              <>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form={CREATE_FORM_ID} disabled={createFamily.isPending}>
                  {createFamily.isPending && <Loader2Icon className="animate-spin" aria-hidden />}
                  {createFamily.isPending ? 'Creating' : 'Create family'}
                </Button>
              </>
            }
          >
            <Form {...createForm}>
              <form id={CREATE_FORM_ID} onSubmit={onCreate} className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={createForm.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field
                      label="Family name"
                      error={fieldState.error?.message}
                      className="sm:col-span-2"
                    >
                      {({ id, describedBy, invalid }) => (
                        <Input
                          id={id}
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          placeholder="Our household"
                          autoComplete="off"
                          {...field}
                        />
                      )}
                    </Field>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="currency"
                  render={({ field, fieldState }) => (
                    <Field label="Currency" error={fieldState.error?.message}>
                      {({ id, describedBy, invalid }) => (
                        <NativeSelect
                          id={id}
                          aria-describedby={describedBy}
                          aria-invalid={invalid}
                          {...field}
                        >
                          {currencyOptions.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code}, {c.name}
                              {c.symbol ? ` (${c.symbol})` : ''}
                            </option>
                          ))}
                        </NativeSelect>
                      )}
                    </Field>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="originAmount"
                  render={({ field, fieldState }) => (
                    <Field
                      label="Opening balance"
                      error={fieldState.error?.message}
                      help="What the household holds today. At least 1."
                    >
                      {({ id, describedBy, invalid }) => (
                        <div className="relative">
                          <Input
                            id={id}
                            aria-describedby={describedBy}
                            aria-invalid={invalid}
                            type="number"
                            step="any"
                            min={1}
                            inputMode="decimal"
                            placeholder="100.00"
                            className="fig pr-14"
                            {...field}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                            {createForm.watch('currency') || 'USD'}
                          </span>
                        </div>
                      )}
                    </Field>
                  )}
                />
              </form>
            </Form>
          </FosModalPanel>
        </FosModalOverlay>
      )}
    </AppShell>
  )
}
