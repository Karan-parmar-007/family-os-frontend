import { resolveAppUrl } from '#/lib/sso/sso-client'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Logo } from '#/components/brand/logo'

export const Route = createFileRoute('/reset-password')({
  component: ResetPasswordRedirect,
})

/**
 * Hands over to the sign-in service. The address is built in the browser
 * only: the server cannot know which host the visitor used.
 */
function ResetPasswordRedirect() {
  const [href, setHref] = useState<string | null>(null)

  useEffect(() => {
    const url = `${resolveAppUrl(import.meta.env.VITE_SSO_URL || 'http://localhost:5173')}/reset-password`
    setHref(url)
    window.location.replace(url)
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-[28rem] text-center" aria-live="polite">
        <Logo />
        <h1 className="mt-8 text-xl leading-snug">Taking you to reset your password</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">This takes a moment.</p>
        {href && (
          <p className="mt-6 text-sm">
            Nothing happening?{' '}
            <a href={href} className="font-medium text-brand underline underline-offset-4">
              Continue to reset your password
            </a>
          </p>
        )}
      </div>
    </main>
  )
}
