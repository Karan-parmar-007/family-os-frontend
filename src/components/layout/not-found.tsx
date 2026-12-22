import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Logo } from '#/components/brand/logo'

export function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-[28rem]">
        <Logo />
        <h1 className="mt-8 text-[1.625rem] leading-tight sm:text-[1.875rem]">Page not found</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This address does not lead anywhere in Family OS. It may have been mistyped or moved.
        </p>
        <div className="form-actions mt-8 sm:justify-start">
          <Button variant="outline" onClick={() => window.history.back()}>
            Go back
          </Button>
          <Button asChild>
            <Link to="/">Go to dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
