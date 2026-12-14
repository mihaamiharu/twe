import type { Database } from 'bun:sqlite';
import type { Context, MiddlewareHandler } from 'hono';
import { ensureSandboxSeeded } from './db';
import { verifyAuthToken } from './jwt';
import { DEFAULT_SANDBOX_ID } from './seed';
import type { AppEnv, PublicUser, UserRole } from './types';
import { isValidSandboxId, jsonError } from './validation';

export function wantsHtml(req: Request): boolean {
  const secFetchDest = req.headers.get('sec-fetch-dest');
  const secFetchMode = req.headers.get('sec-fetch-mode');
  if (secFetchDest === 'document' || secFetchMode === 'navigate') {
    return true;
  }
  const accept = (req.headers.get('accept') ?? '').toLowerCase();
  if (accept.includes('application/json')) return false;
  return accept.includes('text/html');
}

export function createSandboxMiddleware(db: Database): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const rawHeader = c.req.header('x-sandbox-id');
    const trimmed = rawHeader?.trim() ?? '';
    const sandboxId = trimmed.length > 0 ? trimmed : DEFAULT_SANDBOX_ID;

    if (!isValidSandboxId(sandboxId)) {
      return jsonError(c, 422, 'Header X-Sandbox-Id tidak valid.', {
        'X-Sandbox-Id': [
          'Hanya boleh berisi huruf, angka, titik, underscore, atau tanda hubung (1–64 karakter).',
        ],
      });
    }

    c.set('sandboxId', sandboxId);
    c.header('X-Sandbox-Id', sandboxId);

    // Skip lazy auto-seed for /health, /openapi.json, /docs, /testing/reset, and static assets
    const pathname = new URL(c.req.url).pathname;
    const isStaticOrMeta =
      pathname === '/health' ||
      pathname === '/openapi.json' ||
      pathname === '/docs' ||
      pathname === '/testing/reset' ||
      pathname.startsWith('/assets/') ||
      pathname.startsWith('/images/');

    if (!isStaticOrMeta) {
      await ensureSandboxSeeded(db, sandboxId);
    }

    await next();
  };
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  wallet_balance: number;
}

export function createRequireAuth(db: Database): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const authHeader = c.req.header('authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonError(c, 401, 'Autentikasi diperlukan. Token Bearer tidak ditemukan.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return jsonError(c, 401, 'Autentikasi diperlukan. Token Bearer tidak valid.');
    }

    const payload = await verifyAuthToken(token);
    const sandboxId = c.get('sandboxId');
    if (!payload || payload.sandboxId !== sandboxId) {
      return jsonError(c, 401, 'Token tidak valid, kedaluwarsa, atau tidak sesuai sandbox.');
    }

    const row = db
      .query<UserRow, [string, string]>(
        'SELECT id, name, email, role, wallet_balance FROM users WHERE sandbox_id = ? AND id = ?',
      )
      .get(sandboxId, payload.sub);

    if (!row) {
      return jsonError(c, 401, 'Sesi pengguna tidak ditemukan pada sandbox ini.');
    }

    const user: PublicUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      walletBalance: row.wallet_balance,
    };
    c.set('authUser', user);
    await next();
  };
}

export function requireRole(...allowedRoles: UserRole[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const authUser = c.get('authUser');
    if (!authUser) {
      return jsonError(c, 401, 'Autentikasi diperlukan.');
    }
    if (!allowedRoles.includes(authUser.role)) {
      return jsonError(c, 403, 'Akses ditolak. Role kamu tidak punya izin untuk aksi ini.');
    }
    await next();
  };
}

export function getAuthUserOrFail(c: Context<AppEnv>): PublicUser {
  const user = c.get('authUser');
  if (!user) {
    throw new Error('requireAuth middleware must run before handler');
  }
  return user;
}
