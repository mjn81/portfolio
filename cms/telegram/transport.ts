/**
 * Every call to api.telegram.org goes through this one module, so handlers can be tested with a
 * fake transport. Errors never contain the bot token.
 */
export type Transport = {
  call: <T = unknown>(method: string, params?: Record<string, unknown>) => Promise<T>
  /** Downloads a file by the `file_path` that getFile returned. */
  download: (filePath: string) => Promise<Buffer>
}

const API = 'https://api.telegram.org'

const token = () => {
  const t = process.env.TELEGRAM_BOT_TOKEN
  if (!t) throw new Error('TELEGRAM_BOT_TOKEN is not set')
  return t
}

async function request(url: string, init: RequestInit, label: string): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch (err) {
    const cause = (err as { cause?: { code?: string } }).cause?.code || (err as Error).name
    throw new Error(`Telegram ${label}: network error (${cause})`)
  }
}

export const httpTransport: Transport = {
  async call<T>(method: string, params: Record<string, unknown> = {}) {
    // Long polling holds the request open for `timeout` seconds.
    const wait = ((typeof params.timeout === 'number' ? params.timeout : 0) + 20) * 1000
    const res = await request(
      `${API}/bot${token()}/${method}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(wait) },
      method,
    )
    const body = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null
    if (!body?.ok) throw new Error(`Telegram ${method} failed: ${res.status} ${body?.description ?? ''}`.trim())
    return body.result as T
  },
  async download(filePath: string) {
    const res = await request(`${API}/file/bot${token()}/${filePath}`, { signal: AbortSignal.timeout(60_000) }, 'download')
    if (!res.ok) throw new Error(`Telegram download failed: ${res.status}`)
    return Buffer.from(await res.arrayBuffer())
  },
}

const g = globalThis as unknown as { __telegramTransport?: Transport }

export const transport = (): Transport => g.__telegramTransport ?? httpTransport
export const setTransport = (t: Transport | undefined) => {
  g.__telegramTransport = t
}
