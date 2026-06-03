import * as jose from 'jose';

// Ensure we have a secret that is at least 32 characters long for HS256
const secretString = process.env.JWT_SECRET || 'default-secret-fallback-for-development-only-at-least-32-chars';
const JWT_SECRET = new TextEncoder().encode(secretString);

export async function signToken(
  payload: Record<string, any>,
  expiresIn: string = '7d'
): Promise<string> {
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

export async function verifyToken<T = any>(token: string): Promise<T> {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return payload as unknown as T;
  } catch (error) {
    throw new Error('Invalid token');
  }
}
