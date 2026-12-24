import { randomBytes } from 'node:crypto'

import { say } from './api'

/** Anything that changes or publishes something waits here for a Yes. Kept in memory, single use. */
type Pending = { run: () => Promise<string | void>; expires: number }

const TTL = 10 * 60_000
const g = globalThis as unknown as { __telegramPending?: Map<string, Pending> }
const pending = (g.__telegramPending ??= new Map<string, Pending>())

export async function confirm(question: string, run: Pending['run']) {
  const now = Date.now()
  for (const [k, v] of pending) if (v.expires < now) pending.delete(k)
  const id = randomBytes(8).toString('hex')
  pending.set(id, { run, expires: now + TTL })
  await say(question, [[{ text: 'Yes', callback_data: `ok:${id}` }, { text: 'Cancel', callback_data: `no:${id}` }]])
}

/** Removes the action first, so a double tap cannot run it twice. */
export function take(id: string): Pending['run'] | null {
  const p = pending.get(id)
  pending.delete(id)
  return p && p.expires >= Date.now() ? p.run : null
}
