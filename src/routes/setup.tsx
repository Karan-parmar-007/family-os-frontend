import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Logo } from '#/components/brand/logo'
import { Field } from '#/components/app/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { NativeSelect } from '#/components/ui/native-select'
import { useSession } from '#/hooks/api/use-session'
import { useSetupProfile } from '#/hooks/api/use-me'
import { requireSetupPending } from '#/lib/auth/guards'

export const Route = createFileRoute('/setup')({
  beforeLoad: requireSetupPending,
  component: SetupPage,
})

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
]

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'UTC',
]

function SetupPage() {
  const navigate = useNavigate()
  const { data: session } = useSession()
  const setupMutation = useSetupProfile()

  const [displayName, setDisplayName] = useState(session?.name || '')
  const [currencyCode, setCurrencyCode] = useState('USD')
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  )
  const [savingsOrigin, setSavingsOrigin] = useState('0')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError(null)

    const errors: Record<string, string> = {}
    if (!displayName.trim()) {
      errors.displayName = 'Display name is required'
    }
    const originNum = parseFloat(savingsOrigin || '0')
    if (isNaN(originNum) || originNum < 0) {
      errors.personalSavingsOrigin = 'Initial savings must be 0 or greater'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    try {
      await setupMutation.mutateAsync({
        displayName: displayName.trim(),
        currencyCode,
        timezone: TIMEZONES.includes(timezone) ? timezone : 'Asia/Kolkata',
        personalSavingsOrigin: savingsOrigin || '0',
      })
      navigate({ to: '/families' })
    } catch (err: any) {
      if (err?.detail && typeof err.detail === 'object') {
        setFieldErrors(err.detail)
      } else {
        setGeneralError(err?.message || 'Failed to complete profile setup. Please try again.')
      }
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-4 py-10 text-foreground sm:justify-center sm:py-16">
      <div className="w-full max-w-[28rem]">
        <Logo />
        <h1 className="mt-8 text-[1.625rem] leading-tight sm:text-[1.875rem]">Set up your space</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          A few details for your personal ledger. You can change them later in your profile.
        </p>

        {generalError && (
          <p
            role="alert"
            className="mt-6 rounded-[8px] border border-border bg-card px-4 py-3 text-sm text-negative"
          >
            {generalError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <Field label="Display name" error={fieldErrors.displayName}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="displayName"
                type="text"
                autoComplete="name"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
              />
            )}
          </Field>

          <Field
            label="Personal currency"
            help="Amounts in your personal ledger are kept in this currency."
            error={fieldErrors.currencyCode}
          >
            {({ id, describedBy, invalid }) => (
              <NativeSelect
                id={id}
                name="currency"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>

          <Field
            label="Time zone"
            help="Scheduled income and payments are applied at 18:00 in this time zone."
            error={fieldErrors.timezone}
          >
            {({ id, describedBy, invalid }) => (
              <NativeSelect
                id={id}
                name="timezone"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replace(/_/g, ' ')}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>

          <Field
            label="Starting savings"
            help="What you hold today. It opens your personal savings ledger; leave it at 0 to start empty."
            error={fieldErrors.personalSavingsOrigin}
          >
            {({ id, describedBy, invalid }) => (
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <span
                    aria-hidden
                    className="code pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
                  >
                    {currencyCode}
                  </span>
                  <Input
                    id={id}
                    name="savingsOrigin"
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    value={savingsOrigin}
                    onChange={(e) => setSavingsOrigin(e.target.value)}
                    placeholder="0.00"
                    className="fig pl-14"
                  />
                </div>
                <Button type="button" variant="ghost" onClick={() => setSavingsOrigin('0')}>
                  Start at 0
                </Button>
              </div>
            )}
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={setupMutation.isPending}>
            {setupMutation.isPending ? 'Setting up…' : 'Finish setup'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Signed in as {session?.email || 'your account'}
        </p>
      </div>
    </main>
  )
}
