import { APIError, type CollectionBeforeOperationHook } from 'payload'
import { verifyAltcha } from './altcha'
import { allowBurst, clientIp, hashIp } from './rate-limit'

/** The cookie the sign-in page's ALTCHA check leaves for the next login request (cms/admin/LoginCheck). */
export const LOGIN_CHECK_COOKIE = 'mjn_login_check'

/** Sign-in attempts allowed per address. The account itself also locks after 5 wrong passwords. */
const ATTEMPTS = 10
const WINDOW_MS = 15 * 60_000

function readCookie(header: string | null, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) {
      try {
        return decodeURIComponent(v.join('='))
      } catch {
        return undefined
      }
    }
  }
  return undefined
}

/**
 * Every sign-in from outside the server needs a fresh, solved ALTCHA check, and each address gets
 * a limited number of tries. Runs before Payload looks at the password, so neither a guess nor a
 * flood of guesses reaches it. Server code (local API: invites, scripts) is not affected, and the
 * set-password link is a different operation (resetPassword).
 */
export const guardLogin: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'login' || req.payloadAPI === 'local') return args

  if (!allowBurst(`login:${hashIp(clientIp(req.headers))}`, ATTEMPTS, WINDOW_MS)) {
    throw new APIError('Too many sign-in attempts. Wait 15 minutes and try again.', 429, null, true)
  }

  const check = await verifyAltcha(readCookie(req.headers.get('cookie'), LOGIN_CHECK_COOKIE))
  if (check === 'used') throw new APIError('That robot check was already used. Press it again, then sign in.', 400, null, true)
  if (check !== 'ok') throw new APIError('Press "I\'m not a robot" first, then sign in.', 400, null, true)
  return args
}
