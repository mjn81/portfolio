import { createHmac } from 'node:crypto'

/**
 * The visitor's address as seen by our reverse proxy: X-Real-IP, else the last X-Forwarded-For
 * entry (the one the proxy appended; earlier entries are whatever the client claimed).
 */
export function clientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',').pop()?.trim() ||
    'unknown'
  )
}

export function hashIp(ip: string): string {
  const secret = process.env.IP_HASH_SECRET || process.env.PAYLOAD_SECRET
  if (!secret) throw new Error('IP_HASH_SECRET is not set')
  return createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32)
}

const g = globalThis as unknown as { __burst?: Map<string, number[]> }
const hits = (g.__burst ??= new Map<string, number[]>())

/** Small in-memory sliding window against bursts. Records the hit and says whether it is allowed. */
export function allowBurst(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now()
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (v[v.length - 1] <= now - windowMs) hits.delete(k)
  }
  const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs)
  const ok = recent.length < max
  if (ok) recent.push(now)
  hits.set(key, recent)
  return ok
}
