import { useState } from 'react'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '#/components/ui/tooltip'
import { Toaster } from '#/components/ui/sonner'
import { createQueryClient } from '#/lib/query/client'
import { useSsoSessionSync } from '#/hooks/api/use-auth'

import { NotFound } from '#/components/layout/not-found'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'color-scheme', content: 'light' },
      { name: 'theme-color', content: '#f6f3ee' },
      { title: 'Family OS' },
      {
        name: 'description',
        content:
          'Family OS keeps household and personal money in one place: savings, income, expenses, debts, insurance and documents.',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      // Fonts come from two hosts; opening the connections early takes a
      // round trip off the first paint on a phone.
      { rel: 'preconnect', href: 'https://api.fontshare.com' },
      { rel: 'preconnect', href: 'https://cdn.fontshare.com', crossOrigin: 'anonymous' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createQueryClient())

  return (
    <html lang="en" className="overflow-x-clip" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="overflow-x-clip font-sans antialiased [overflow-wrap:anywhere]">
        <QueryClientProvider client={queryClient}>
          <SsoSessionSync />
          <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          <Toaster position="top-right" richColors closeButton />
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  )
}

/** Clears cached data when SSO reports a login/logout (e.g. from another tab). */
function SsoSessionSync() {
  useSsoSessionSync()
  return null
}
