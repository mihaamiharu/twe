import { sign, verify } from 'hono/jwt';
import type { PublicUser, UserRole } from './types';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  sandboxId: string;
  iat: number;
  exp: number;
}

const DEFAULT_JWT_SECRET = 'twe-labs-space-booking-dev-secret-change-in-prod';
const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || DEFAULT_JWT_SECRET;
}

export async function signAuthToken(user: PublicUser, sandboxId: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    sandboxId,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  return sign(payload, getJwtSecret(), 'HS256');
}

export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const payload = await verify(token, getJwtSecret(), 'HS256');
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      (payload.role !== 'MEMBER' && payload.role !== 'APPROVER') ||
      typeof payload.sandboxId !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      sandboxId: payload.sandboxId,
      iat: typeof payload.iat === 'number' ? payload.iat : 0,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
