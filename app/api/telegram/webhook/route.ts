import config from '@payload-config'
import { timingSafeEqual } from 'node:crypto'
import { after } from 'next/server'
import { getPayload } from 'payload'

import { handleUpdate, type Update } from '@/cms/telegram/bot'

export const dynamic = 'force-dynamic'

function fromTelegram(request: Request) {
  const expected = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET || '')
  const got = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') || '')
  return expected.length > 0 && got.length === expected.length && timingSafeEqual(got, expected)
}

export async function POST(request: Request) {
  if (!fromTelegram(request)) return new Response('Unauthorized', { status: 401 })
  const update = (await request.json().catch(() => null)) as Update | null
  if (!update || typeof update.update_id !== 'number') return new Response('Bad request', { status: 400 })
  // Answer at once so Telegram does not resend while a command is still working.
  after(async () => {
    const payload = await getPayload({ config })
    await handleUpdate(payload, update).catch((err) => payload.logger.error(`Telegram update failed: ${(err as Error).message}`))
  })
  return new Response('ok')
}
