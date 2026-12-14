import type { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { hashPassword, verifyPassword } from '../crypto';
import { insertWalletTransaction } from '../db';
import { signAuthToken } from '../jwt';
import { createRequireAuth, getAuthUserOrFail } from '../middleware';
import { INITIAL_MEMBER_WALLET } from '../seed';
import type { AppEnv, PublicUser, UserRole } from '../types';
import { isValidEmail, jsonError, parseJsonBody, type FieldErrors } from '../validation';

interface UserAuthRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  wallet_balance: number;
}

export function createAuthRoutes(db: Database): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const requireAuth = createRequireAuth(db);

  routes.post('/auth/register', async (c) => {
    const parsed = await parseJsonBody(c);
    if (!parsed.ok) {
      return jsonError(c, 422, 'Format JSON tidak valid.');
    }

    const { name, email, password } = parsed.data;
    const errors: FieldErrors = {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2) {
      errors.name = ['Nama lengkap wajib diisi minimal 2 karakter.'];
    }
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      errors.email = ['Format email tidak valid.'];
    }
    if (rawPassword.length < 8) {
      errors.password = ['Password minimal 8 karakter.'];
    }

    if (Object.keys(errors).length > 0) {
      return jsonError(c, 422, 'Validasi registrasi gagal.', errors);
    }

    const sandboxId = c.get('sandboxId');
    const existing = db
      .query<{ id: string }, [string, string]>(
        'SELECT id FROM users WHERE sandbox_id = ? AND email = ?',
      )
      .get(sandboxId, cleanEmail);

    if (existing) {
      return jsonError(c, 409, 'Email sudah terdaftar.');
    }

    const userId = `user-${crypto.randomUUID()}`;
    const passwordHash = await hashPassword(rawPassword);
    const now = new Date().toISOString();

    const insertTx = db.transaction(() => {
      db.query(`
        INSERT INTO users (sandbox_id, id, name, email, password_hash, role, wallet_balance, created_at)
        VALUES (?, ?, ?, ?, ?, 'MEMBER', ?, ?)
      `).run(sandboxId, userId, cleanName, cleanEmail, passwordHash, INITIAL_MEMBER_WALLET, now);

      insertWalletTransaction(db, {
        sandboxId,
        userId,
        bookingId: null,
        type: 'INITIAL_CREDIT',
        amount: INITIAL_MEMBER_WALLET,
        balanceAfter: INITIAL_MEMBER_WALLET,
        description: 'Saldo awal pendaftaran Member',
        createdAt: now,
      });
    });

    try {
      insertTx();
    } catch (err) {
      const errCode = (err as { code?: string })?.code;
      const errMsg = err instanceof Error ? err.message : String(err);
      if (errCode === 'SQLITE_CONSTRAINT_UNIQUE' || errMsg.includes('UNIQUE constraint failed')) {
        return jsonError(c, 409, 'Email sudah terdaftar.');
      }
      throw err;
    }

    const user: PublicUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      role: 'MEMBER',
      walletBalance: INITIAL_MEMBER_WALLET,
    };

    const token = await signAuthToken(user, sandboxId);
    return c.json({ token, user }, 201);
  });

  routes.post('/auth/login', async (c) => {
    const parsed = await parseJsonBody(c);
    if (!parsed.ok) {
      return jsonError(c, 422, 'Format JSON tidak valid.');
    }

    const { email, password } = parsed.data;
    const errors: FieldErrors = {};

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      errors.email = ['Format email tidak valid.'];
    }
    if (!rawPassword) {
      errors.password = ['Password wajib diisi.'];
    }

    if (Object.keys(errors).length > 0) {
      return jsonError(c, 422, 'Validasi login gagal.', errors);
    }

    const sandboxId = c.get('sandboxId');
    const row = db
      .query<UserAuthRow, [string, string]>(
        'SELECT id, name, email, password_hash, role, wallet_balance FROM users WHERE sandbox_id = ? AND email = ?',
      )
      .get(sandboxId, cleanEmail);

    if (!row) {
      return jsonError(c, 401, 'Email atau password salah.');
    }

    const valid = await verifyPassword(rawPassword, row.password_hash);
    if (!valid) {
      return jsonError(c, 401, 'Email atau password salah.');
    }

    const user: PublicUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      walletBalance: row.wallet_balance,
    };

    const token = await signAuthToken(user, sandboxId);
    return c.json({ token, user }, 200);
  });

  routes.get('/auth/me', requireAuth, (c) => {
    const user = getAuthUserOrFail(c);
    return c.json({ user }, 200);
  });

  return routes;
}
