/** Minimal OpenRouter chat client that asks for a JSON object. Never logs or returns the key. */
export async function chatJson<T>(args: { model: string; system: string; user: string; temperature?: number; maxTokens?: number }): Promise<T> {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('OPENROUTER_API_KEY is not set')

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: args.model,
      messages: [
        { role: 'system', content: args.system },
        { role: 'user', content: args.user },
      ],
      response_format: { type: 'json_object' },
      temperature: args.temperature ?? 0.3,
      max_tokens: args.maxTokens ?? 1_000,
    }),
    signal: AbortSignal.timeout(180_000),
  })
  const body = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[]
    error?: { message?: string }
  } | null
  if (!res.ok || body?.error) throw new Error(`OpenRouter ${res.status}: ${body?.error?.message ?? res.statusText}`)
  const choice = body?.choices?.[0]
  if (choice?.finish_reason === 'length') throw new Error('The model ran out of output tokens.')
  return parseJson<T>(choice?.message?.content ?? '')
}

export function parseJson<T>(text: string): T {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('The model did not return JSON.')
  return JSON.parse(text.slice(start, end + 1)) as T
}

type Part = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export type ChatResult = { text: string; images: string[]; costUsd: number }

/**
 * General chat call, for image output (modalities) and image input (vision checks).
 * Generated images come back as data URLs or remote URLs.
 */
export async function chat(args: {
  model: string
  content: string | Part[]
  json?: boolean
  modalities?: string[]
  imageConfig?: { aspect_ratio?: string }
  maxTokens?: number
}): Promise<ChatResult> {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('OPENROUTER_API_KEY is not set')
  const body: Record<string, unknown> = { model: args.model, messages: [{ role: 'user', content: args.content }], usage: { include: true } }
  if (args.json) body.response_format = { type: 'json_object' }
  if (args.modalities) body.modalities = args.modalities
  if (args.imageConfig) body.image_config = args.imageConfig
  if (args.maxTokens) body.max_tokens = args.maxTokens
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180_000),
  })
  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: unknown; images?: { image_url?: { url?: string } }[] } }[]
    error?: { message?: string }
    usage?: { cost?: number }
  } | null
  if (!res.ok || data?.error) throw new Error(`OpenRouter ${res.status}: ${data?.error?.message ?? res.statusText}`)
  const message = data?.choices?.[0]?.message
  if (!message) throw new Error('OpenRouter returned no answer.')
  const c = message.content
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((p: { text?: string }) => p?.text ?? '').join('') : ''
  const images = (message.images ?? []).map((i) => i?.image_url?.url).filter((u): u is string => typeof u === 'string')
  return { text, images, costUsd: typeof data?.usage?.cost === 'number' ? data.usage.cost : 0 }
}
