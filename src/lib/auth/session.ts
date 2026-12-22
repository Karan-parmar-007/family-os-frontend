// lib/auth/session.ts
import { authApi } from '#/lib/api/endpoints/auth'
import type { SessionResponse } from '#/lib/api/endpoints/auth'
import { sso } from '#/lib/sso'
import type { SsoUser } from '#/lib/sso/sso-client'

/** Family OS session view plus the live SSO user (role/app_roles from SSO's DB). */
export interface AppSession extends SessionResponse {
  ssoUser: SsoUser | null
}

export const ANONYMOUS_SESSION: Readonly<AppSession> = Object.freeze({
  authenticated: false,
  isOwner: false,
  isAdmin: false,
  email: null,
  userId: null,
  roleName: null,
  name: null,
  profile: null,
  ssoUser: null,
})

/**
 * How long a signed-in answer is reused. Route guards run on every navigation
 * and on every link hover (preload), and each lookup is two requests, one of
 * them to SSO. Without this every click waited on the network before the page
 * could change. API calls still catch an expired session on their own (401 →
 * `sso.refresh()`), and SSO's cross-tab channel clears this on sign-out.
 */
const SIGNED_IN_TTL_MS = 60_000

let inflight: Promise<AppSession> | null = null
let cached: { session: AppSession; at: number } | null = null

function isFresh(entry: typeof cached): entry is NonNullable<typeof cached> {
  return entry !== null && Date.now() - entry.at < SIGNED_IN_TTL_MS
}

/** Forget the remembered session (sign-out, profile created or changed). */
export function invalidateSession(): void {
  cached = null
}

if (typeof window !== 'undefined') {
  sso.onSessionChange(invalidateSession)
}

/**
 * Who is signed in, plus their Family OS profile.
 *
 * `sso.getSession()` asks SSO directly (same-origin `/api/auth/session`, so the
 * refresh cookie is sent and an expired access token is renewed server-side).
 * Only a signed-in user costs a second request, to the Family OS session
 * endpoint, for profile data.
 *
 * Single-flight: guards and hooks that resolve at the same time share one
 * lookup (the SDK also single-flights the SSO call). A complete signed-in
 * answer is remembered briefly; anonymous and profile-less answers are never
 * remembered, so signing in or finishing setup is seen at once.
 */
export function resolveSession(options: { fresh?: boolean } = {}): Promise<AppSession> {
  if (!options.fresh && isFresh(cached)) return Promise.resolve(cached.session)
  if (!inflight) {
    inflight = (async (): Promise<AppSession> => {
      const ssoSession = await sso.getSession()
      if (!ssoSession.authenticated) {
        cached = null
        return ANONYMOUS_SESSION
      }
      const session = await authApi.session()
      const resolved: AppSession = {
        ...session,
        ssoUser: session.authenticated ? ssoSession.user : null,
      }
      cached =
        resolved.authenticated && resolved.profile !== null
          ? { session: resolved, at: Date.now() }
          : null
      return resolved
    })().finally(() => {
      inflight = null
    })
  }
  return inflight
}
