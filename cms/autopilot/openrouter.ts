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
