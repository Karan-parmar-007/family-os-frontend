import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '#/components/layout/app-shell'
import { CategoryManager } from '#/components/common/category-manager'
import { Field } from '#/components/app/field'
import { PageHeader, Panel, Section } from '#/components/app/page'
import { SkeletonBlock } from '#/components/app/states'
import { Button } from '#/components/ui/button'
import { Form, FormField } from '#/components/ui/form'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { useCurrentUser } from '#/hooks/api/use-current-user'
import { useUpdateProfile } from '#/hooks/api/use-me'
import { ApiError } from '#/lib/api'
import { CURRENCIES } from '#/lib/currencies'
import { ConvertAmountsOption } from '#/components/settings/convert-amounts-option'
import { useCurrencies } from '#/hooks/api/use-currencies'
import { useGlobalSavings } from '#/hooks/api/use-savings'
import { invalidateMoneyViews } from '#/lib/query/invalidate'
import { crossRate } from '#/lib/currency-math'
import { sso } from '#/lib/sso'
import { AccessTokensSection } from '#/components/settings/access-tokens'
import { SettingsColumns } from '#/components/settings/settings-layout'

export const Route = createFileRoute('/_authenticated/profile')({
  component: ProfilePage,
})

function ProfilePage() {
  const { data: user } = useCurrentUser()

  const sections = [
    { id: 'name', label: 'Display name' },
    { id: 'currency', label: 'Currency' },
    { id: 'categories', label: 'Categories' },
    { id: 'agent-access', label: 'Agent access' },
    { id: 'sign-in', label: 'Email and password' },
    ...(user?.is_super_admin ? [{ id: 'admin', label: 'Platform admin' }] : []),
  ]

  return (
    <AppShell>
      <PageHeader
        title="Profile"
        description="Your name and currency. Email and password are managed in your single sign-on account."
      />

      <SettingsColumns sections={sections}>
        <div id="name">
          <ProfileSection />
        </div>
        <div id="currency">
          <CurrencySection />
        </div>
        <div id="categories">
          <CategoryManager scope="PERSONAL" />
        </div>
        <div id="agent-access">
          <AccessTokensSection />
        </div>
        <div id="sign-in">
          <SsoAccountSection />
        </div>
        {user?.is_super_admin && (
          <div id="admin">
            <Section
              title="Platform admin"
              description="Cron, users, families and currencies live on the platform admin hub."
            >
              <Panel>
                <Button asChild variant="outline">
                  <Link to="/admin">Open platform admin</Link>
                </Button>
              </Panel>
            </Section>
          </div>
        )}
      </SettingsColumns>
    </AppShell>
  )
}

function CurrencySection() {
  const { data: user, isLoading } = useCurrentUser()
  const update = useUpdateProfile()
  const qc = useQueryClient()
  const { items: currencyItems, rates } = useCurrencies()
  const { data: savings } = useGlobalSavings()
  const [personalCurrency, setPersonalCurrency] = useState('USD')
  const [convertAmounts, setConvertAmounts] = useState(true)

  useEffect(() => {
    if (user) {
      setPersonalCurrency(user.personal_currency)
      setConvertAmounts(true)
    }
  }, [user])

  const handleSave = () => {
    const currencyChanged = Boolean(user && personalCurrency !== user.personal_currency)
    update.mutate(
      {
        currencyCode: personalCurrency,
        ...(currencyChanged
          ? {
              convertAmounts:
                convertAmounts &&
                Boolean(
                  user &&
                    (Object.keys(rates).length === 0 ||
                      crossRate(user.personal_currency, personalCurrency, rates) !== null),
                ),
            }
          : {}),
      },
      {
        onSuccess: () => {
          invalidateMoneyViews(qc)
          void qc.invalidateQueries({ queryKey: ['currentUser'] })
          toast.success('Currency updated')
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : 'Update failed'),
      },
    )
  }

  const currencyOptions =
    currencyItems.length > 0
      ? currencyItems.map((c) => ({ code: c.code, label: `${c.code} - ${c.name} (${c.symbol})` }))
      : CURRENCIES
  const listed = currencyOptions.some((c) => c.code === personalCurrency)
  const savedCurrency = user?.personal_currency

  return (
    <Section
      title="Currency"
      description="Your own money is kept in this currency, and every family's amounts are shown to you in it."
    >
      <Panel>
        {isLoading ? (
          <SkeletonBlock className="h-10 w-full sm:w-1/2" />
        ) : (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              handleSave()
            }}
          >
            <Field label="Personal currency">
              {({ id, describedBy }) => (
                <NativeSelect
                  id={id}
                  aria-describedby={describedBy}
                  value={personalCurrency}
                  onChange={(event) => {
                    setPersonalCurrency(event.target.value)
                    setConvertAmounts(true)
                  }}
                >
                  {!listed && personalCurrency && (
                    <option value={personalCurrency}>{personalCurrency}</option>
                  )}
                  {currencyOptions.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            {savedCurrency && personalCurrency !== savedCurrency && (
              <ConvertAmountsOption
                from={savedCurrency}
                to={personalCurrency}
                sample={savings?.totalSavings == null ? null : Number(savings.totalSavings)}
                checked={convertAmounts}
                onCheckedChange={setConvertAmounts}
              />
            )}
            <div className="form-actions sm:col-span-2">
              <Button type="submit" disabled={update.isPending}>
                {update.isPending && <Loader2Icon className="motion-safe:animate-spin" aria-hidden />}
                Save currency
              </Button>
            </div>
          </form>
        )}
      </Panel>
    </Section>
  )
}

const profileSchema = z.object({
  name: z.string().min(2, 'Enter your name'),
})

function ProfileSection() {
  const { data: user, isLoading } = useCurrentUser()
  const update = useUpdateProfile()
  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (user) form.reset({ name: user.name })
  }, [user, form])

  const onSubmit = form.handleSubmit((values) => {
    update.mutate(
      { displayName: values.name },
      {
        onSuccess: () => toast.success('Profile updated'),
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : 'Update failed'),
      },
    )
  })

  return (
    <Section title="Display name" description="How you appear to the other members of your families.">
      <Panel>
        {isLoading ? (
          <SkeletonBlock className="h-10 w-full sm:w-1/2" />
        ) : (
          <Form {...form}>
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field label="Name" error={fieldState.error?.message}>
                    {({ id, describedBy, invalid }) => (
                      <Input
                        id={id}
                        aria-describedby={describedBy}
                        aria-invalid={invalid}
                        autoComplete="name"
                        {...field}
                      />
                    )}
                  </Field>
                )}
              />
              <div className="form-actions sm:col-span-2">
                <Button type="submit" disabled={update.isPending}>
                  {update.isPending && <Loader2Icon className="motion-safe:animate-spin" aria-hidden />}
                  Save display name
                </Button>
              </div>
            </form>
          </Form>
        )}
      </Panel>
    </Section>
  )
}

function SsoAccountSection() {
  const { data: user } = useCurrentUser()

  return (
    <Section
      title="Email and password"
      description="Sign-in is handled by your single sign-on account. Family OS only keeps your workspace profile."
    >
      <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Signed in as</p>
          <p className="truncate text-sm font-medium">{user?.email || 'Signed in via SSO'}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 max-sm:[&>*]:flex-1">
          <Button asChild variant="ghost">
            <a href={sso.loginUrl('/profile')}>Sign in again</a>
          </Button>
          <Button asChild variant="outline">
            <a href={sso.accountUrl()}>Open SSO account</a>
          </Button>
        </div>
      </Panel>
    </Section>
  )
}
