import { LogoMark } from '#/components/brand/logo'

/** Shown while the session is checked and a signed-in screen's code loads. */
export function AppLoading() {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading Family OS</span>
      <div className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-desk p-4 lg:block">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <div className="skeleton h-4 w-20" />
        </div>
        <div className="skeleton mt-5 h-11 w-full" />
        <div className="mt-6 space-y-2.5">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="skeleton h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="lg:pl-60">
        <div className="flex h-[var(--shell-bar)] items-center justify-between border-b border-border px-4 lg:px-8">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton size-8 rounded-full" />
        </div>
        <div className="app-page space-y-6">
          <div className="skeleton h-8 w-56" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-64 w-full" />
        </div>
      </div>
    </div>
  )
}
