import { transport } from './transport'

export type Button = { text: string; callback_data?: string; url?: string }
export type Keyboard = Button[][]

/** The owner's private chat id, which is also the owner's user id. */
export const ownerId = (): number | null => {
  const id = Number(process.env.TELEGRAM_CHAT_ID)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export const botConfigured = () => !!process.env.TELEGRAM_BOT_TOKEN && ownerId() !== null

export const siteUrl = () => (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

/** Telegram refuses link buttons to localhost and the like. */
export const linkable = (url: string) => /^https:\/\/[^/]+\.[a-z]{2,}(\/|$)/i.test(url)

export const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

/** Plain text only (no parse_mode), so nothing a visitor or a model writes is read as markup. */
export async function send(chatId: number, text: string, keyboard?: Keyboard): Promise<{ message_id: number }> {
  return transport().call('sendMessage', {
    chat_id: chatId,
    text: clip(text, 4000),
    link_preview_options: { is_disabled: true },
    ...(keyboard?.length ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  })
}

export const say = (text: string, keyboard?: Keyboard) => send(ownerId()!, text, keyboard)
