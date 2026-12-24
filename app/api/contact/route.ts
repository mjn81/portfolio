import config from '@payload-config'
import { after } from 'next/server'
import { getPayload } from 'payload'
import { z } from 'zod'

import { verifyAltcha } from '@/cms/spam/altcha'
import { allowBurst, clientIp, hashIp } from '@/cms/spam/rate-limit'
import { notifyNewMessage } from '@/cms/telegram/notify'

const PER_HOUR = 5
const TOO_MANY = "That's a lot of messages. Try again in an hour, or email me directly."

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255),
  email: z.string().trim().email('Invalid email address').max(255),
  subject: z.string().max(400).optional(),
  topic: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1, 'Message is required').max(5000, 'Keep it under 5000 characters'),
})

/** Messages being saved right now, per IP, so parallel requests cannot slip past the hourly limit. */
const inFlight = new Map<string, number>()

const fail = (error: string, status: number, details?: unknown) => Response.json({ error, details }, { status })

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
    if (!body || typeof body !== 'object') throw new SyntaxError('not an object')
  } catch {
    return fail('Invalid request body', 400)
  }

  try {
    const ipHash = hashIp(clientIp(request.headers))
    if (!allowBurst(`contact:${ipHash}`, 20)) return fail('Slow down a little and try again in a minute.', 429)

    // The honeypot: people never see this field, so anything in it is a bot.
    if (body.website) return fail("Your message couldn't be accepted. Email me directly instead.", 400)

    const parsed = contactSchema.safeParse(body)
    if (!parsed.success) return fail('Validation failed', 400, parsed.error.format())
    const { name, email, subject, topic, message } = parsed.data

    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({
      collection: 'messages',
      overrideAccess: true,
      where: { and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: new Date(Date.now() - 3_600_000).toISOString() } }] },
    })
    const pending = inFlight.get(ipHash) ?? 0
    if (totalDocs + pending >= PER_HOUR) return fail(TOO_MANY, 429)

    inFlight.set(ipHash, pending + 1)
    try {
      const check = await verifyAltcha(body.altcha)
      if (check === 'used') return fail('That spam check was already used. Press the check again.', 400)
      if (check !== 'ok') return fail('The spam check failed or expired. Press the check again.', 400)

      const doc = await payload.create({
        collection: 'messages',
        overrideAccess: true,
        data: { name, email, topic, subject: subject?.trim().slice(0, 255) || 'Message from the website', message, status: 'new', ipHash },
      })
      after(() => notifyNewMessage(payload, doc))
      return Response.json({ message: 'Message received successfully!' }, { status: 201 })
    } finally {
      const left = (inFlight.get(ipHash) ?? 1) - 1
      if (left > 0) inFlight.set(ipHash, left)
      else inFlight.delete(ipHash)
    }
  } catch (err) {
    console.error('Contact form error:', err)
    return fail("The message didn't send. Try again, or email me directly.", 500)
  }
}
