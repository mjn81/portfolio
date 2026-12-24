/**
 * Registers the bot's commands and, unless TELEGRAM_MODE=polling, its webhook.
 * Run on the server: pnpm telegram:setup
 */
import { siteUrl } from '../cms/telegram/api'
import { UPDATE_TYPES } from '../cms/telegram/polling'
import { transport } from '../cms/telegram/transport'

const commands = [
  ['menu', 'All actions'],
  ['inbox', 'Latest messages'],
  ['drafts', 'Drafts waiting'],
  ['posts', 'Published posts'],
  ['autopilot', 'Blog autopilot'],
  ['invite', 'Invite someone: email role'],
  ['people', 'Who has access'],
  ['cv', 'Replace the CV'],
  ['stats', 'Site counts'],
  ['settings', 'Current settings'],
  ['help', 'What I can do'],
]

const api = transport()
const owner = Number(process.env.TELEGRAM_CHAT_ID)
if (!owner) throw new Error('TELEGRAM_CHAT_ID is not set')

// Commands are listed only in the owner's chat: strangers see none.
await api.call('deleteMyCommands')
await api.call('setMyCommands', {
  commands: commands.map(([command, description]) => ({ command, description })),
  scope: { type: 'chat', chat_id: owner },
})
console.log(`Registered ${commands.length} commands.`)

if (process.env.TELEGRAM_MODE === 'polling') {
  await api.call('deleteWebhook')
  console.log('Polling mode: webhook removed.')
} else {
  const url = `${siteUrl()}/api/telegram/webhook`
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!url.startsWith('https://')) throw new Error('NEXT_PUBLIC_SERVER_URL must be https for a webhook.')
  if (!secret) throw new Error('TELEGRAM_WEBHOOK_SECRET is not set')
  await api.call('setWebhook', { url, secret_token: secret, allowed_updates: UPDATE_TYPES })
  console.log(`Webhook set to ${url}`)
}
process.exit(0)
