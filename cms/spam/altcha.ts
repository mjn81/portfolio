import { createHmac } from 'node:crypto'
import { createChallenge, randomInt, verifySolution, type Challenge, type Payload as AltchaPayload } from 'altcha-lib'
import { deriveKey } from 'altcha-lib/algorithms/pbkdf2'

/**
 * Self-hosted ALTCHA (proof of work, no third party). Challenges are stateless and signed with
 * ALTCHA_HMAC_KEY. A solved payload is accepted once: used signatures are kept in memory until
 * they expire, which is enough for a single Node process.
 */
export const ALTCHA_TTL_SEC = 10 * 60

const secret = () => {
  const key = process.env.ALTCHA_HMAC_KEY
  if (!key) throw new Error('ALTCHA_HMAC_KEY is not set')
  return key
}
const derived = (label: string) => createHmac('sha256', secret()).update(label).digest('hex')
const keys = () => ({ hmacSignatureSecret: derived('altcha-challenge'), hmacKeySignatureSecret: derived('altcha-key') })

const g = globalThis as unknown as { __altchaUsed?: Map<string, number> }
const used = (g.__altchaUsed ??= new Map<string, number>())

export function createAltchaChallenge(): Promise<Challenge> {
  return createChallenge({
    algorithm: 'PBKDF2/SHA-256',
    cost: 1_000,
    counter: randomInt(2_000, 700),
    deriveKey,
    expiresAt: Math.floor(Date.now() / 1000) + ALTCHA_TTL_SEC,
    ...keys(),
  })
}

export type AltchaResult = 'ok' | 'invalid' | 'used'

/** Checks the browser's base64 payload and spends it. */
export async function verifyAltcha(raw: unknown): Promise<AltchaResult> {
  if (typeof raw !== 'string' || !raw || raw.length > 4096) return 'invalid'
  let data: AltchaPayload
  try {
    data = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')) as AltchaPayload
  } catch {
    return 'invalid'
  }
  const { challenge, solution } = data ?? {}
  if (!challenge?.parameters?.expiresAt || typeof challenge.signature !== 'string' || !solution) return 'invalid'
  try {
    const res = await verifySolution({ challenge, solution, deriveKey, ...keys() })
    if (!res.verified) return 'invalid'
  } catch {
    return 'invalid'
  }
  // Check and mark with no await in between, so two parallel requests cannot both pass.
  const now = Date.now()
  for (const [sig, exp] of used) if (exp <= now) used.delete(sig)
  if (used.has(challenge.signature)) return 'used'
  used.set(challenge.signature, challenge.parameters.expiresAt * 1000)
  return 'ok'
}
