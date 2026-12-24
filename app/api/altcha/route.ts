import { createAltchaChallenge } from '@/cms/spam/altcha'
import { allowBurst, clientIp, hashIp } from '@/cms/spam/rate-limit'

export const dynamic = 'force-dynamic'

const noStore = { 'Cache-Control': 'no-store' }

/** A fresh signed proof-of-work challenge for the contact form. */
export async function GET(request: Request) {
  try {
    if (!allowBurst(`challenge:${hashIp(clientIp(request.headers))}`, 30)) {
      return Response.json({ error: 'Too many requests' }, { status: 429, headers: noStore })
    }
    return Response.json(await createAltchaChallenge(), { headers: noStore })
  } catch (err) {
    console.error('ALTCHA challenge failed:', err)
    return Response.json({ error: 'Unavailable' }, { status: 500, headers: noStore })
  }
}
