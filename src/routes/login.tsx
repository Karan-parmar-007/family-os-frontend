import { redirectIfAuthenticated } from '#/lib/auth/guards'
import { sso } from '#/lib/sso'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Logo } from '#/components/brand/logo'

export const Route = createFileRoute('/login')({
  beforeLoad: redirectIfAuthenticated,
  component: LoginRedirect,
})

/**
 * Hands over to the sign-in service. The address is built in the browser
 * only: the server cannot know which host the visitor used.
 */
function LoginRedirect() {
  const [href, setHref] = useState<string | null>(null)

  useEffect(() => {
    const url = sso.loginUrl('/personal/dashboard')
    setHref(url)
    window.location.replace(url)
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-[28rem] text-center" aria-live="polite">
        <Logo />
        <h1 className="mt-8 text-xl leading-snug">Taking you to sign in</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">This takes a moment.</p>
        {href && (
          <p className="mt-6 text-sm">
            Nothing happening?{' '}
            <a href={href} className="font-medium text-brand underline underline-offset-4">
              Continue to sign in
            </a>
          </p>
        )}
      </div>
    </main>
  )
}
