import type { Payload } from 'payload'

import { botConfigured } from './api'
import { handleUpdate, type Update } from './bot'
import { transport } from './transport'

const g = globalThis as unknown as { __telegramPolling?: boolean }

export const UPDATE_TYPES = ['message', 'callback_query', 'my_chat_member', 'channel_post']

/** Long polling for servers without a public URL (TELEGRAM_MODE=polling). Starts once per process. */
export function startTelegramPolling(payload: Payload) {
  if (process.env.TELEGRAM_MODE !== 'polling' || process.env.NEXT_PHASE === 'phase-production-build') return
  if (!botConfigured() || g.__telegramPolling) return
  g.__telegramPolling = true

  void (async () => {
    let offset = 0
    let webhookRemoved = false
    let wait = 1_000
    payload.logger.info('Telegram: long polling started')
    for (;;) {
      try {
        // getUpdates is refused while a webhook is registered.
        if (!webhookRemoved) {
          await transport().call('deleteWebhook')
          webhookRemoved = true
        }
        const updates = await transport().call<Update[]>('getUpdates', { offset, timeout: 30, allowed_updates: UPDATE_TYPES })
        wait = 1_000
        for (const u of updates) {
          offset = u.update_id + 1
          await handleUpdate(payload, u).catch((err) => payload.logger.error(`Telegram update failed: ${(err as Error).message}`))
        }
      } catch (err) {
        payload.logger.error((err as Error).message)
        await new Promise((r) => setTimeout(r, wait))
        wait = Math.min(wait * 2, 60_000)
      }
    }
  })()
}
