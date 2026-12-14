import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { getSeedPasswordHash } from './crypto';
import { SEED_PASSWORD, SEED_SPACES, SEED_USERS, SEED_VOUCHERS } from './seed';
import type { WalletTransactionType } from './types';

function ensureColumn(db: Database, table: string, column: string, definition: string): void {
  const columns = db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all();
  if (!columns.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function insertWalletTransaction(
  db: Database,
  params: {
    id?: string;
    sandboxId: string;
    userId: string;
    bookingId: string | null;
    type: WalletTransactionType;
    amount: number;
    balanceAfter: number;
    description: string;
    createdAt: string;
  },
): void {
  const id = params.id ?? `wtx-${crypto.randomUUID()}`;
  db.query(
    `INSERT INTO wallet_transactions (
       sandbox_id, id, user_id, booking_id, type, amount, balance_after, description, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.sandboxId,
    id,
    params.userId,
    params.bookingId,
    params.type,
    params.amount,
    params.balanceAfter,
    params.description,
    params.createdAt,
  );
}

export function createDatabase(dbPath: string): Database {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath, { create: true });
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = OFF;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sandboxes (
      sandbox_id TEXT PRIMARY KEY,
      seeded_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      sandbox_id TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('MEMBER', 'APPROVER')),
      wallet_balance INTEGER NOT NULL DEFAULT 1000000,
      created_at TEXT NOT NULL,
      PRIMARY KEY (sandbox_id, id),
      UNIQUE (sandbox_id, email)
    );

    CREATE TABLE IF NOT EXISTS spaces (
      sandbox_id TEXT NOT NULL,
      id TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      hourly_rate INTEGER NOT NULL,
      facilities TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Meeting Room',
      floor TEXT NOT NULL DEFAULT 'Lantai 1',
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 20,
      operating_hours TEXT NOT NULL DEFAULT '08:00–21:00 WIB',
      image_url TEXT NOT NULL DEFAULT '',
      cancellation_policy TEXT NOT NULL DEFAULT 'Gratis batal sebelum jadwal dimulai; saldo & kuota voucher kembali otomatis.',
      PRIMARY KEY (sandbox_id, id)
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      sandbox_id TEXT NOT NULL,
      code TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('PERCENT', 'FIXED')),
      value INTEGER NOT NULL,
      min_spend INTEGER NOT NULL,
      quota INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      PRIMARY KEY (sandbox_id, code)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      sandbox_id TEXT NOT NULL,
      id TEXT NOT NULL,
      booking_code TEXT NOT NULL DEFAULT '',
      space_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      attendees INTEGER NOT NULL,
      purpose TEXT,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      voucher_code TEXT,
      status TEXT NOT NULL CHECK (status IN ('PENDING_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED')),
      rejection_reason TEXT,
      approved_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (sandbox_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_sandbox_slot
      ON bookings (sandbox_id, space_id, date, status);

    CREATE INDEX IF NOT EXISTS idx_bookings_sandbox_user
      ON bookings (sandbox_id, user_id, created_at);

    CREATE TABLE IF NOT EXISTS notifications (
      sandbox_id TEXT NOT NULL,
      id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      booking_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      PRIMARY KEY (sandbox_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_sandbox_user
      ON notifications (sandbox_id, user_id, created_at);

    CREATE TABLE IF NOT EXISTS wallet_transactions (
      sandbox_id TEXT NOT NULL,
      id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      booking_id TEXT,
      type TEXT NOT NULL CHECK (type IN ('INITIAL_CREDIT', 'BOOKING_DEBIT', 'BOOKING_REFUND_CANCEL', 'BOOKING_REFUND_REJECT')),
      amount INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (sandbox_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_wallet_tx_sandbox_user
      ON wallet_transactions (sandbox_id, user_id, created_at);
  `);

  // Idempotent migrations for pre-existing v1.0 SQLite databases on disk
  ensureColumn(db, 'spaces', 'display_order', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'spaces', 'category', "TEXT NOT NULL DEFAULT 'Meeting Room'");
  ensureColumn(db, 'spaces', 'floor', "TEXT NOT NULL DEFAULT 'Lantai 1'");
  ensureColumn(db, 'spaces', 'rating', 'REAL NOT NULL DEFAULT 4.8');
  ensureColumn(db, 'spaces', 'review_count', 'INTEGER NOT NULL DEFAULT 20');
  ensureColumn(db, 'spaces', 'operating_hours', "TEXT NOT NULL DEFAULT '08:00–21:00 WIB'");
  ensureColumn(db, 'spaces', 'image_url', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(
    db,
    'spaces',
    'cancellation_policy',
    "TEXT NOT NULL DEFAULT 'Gratis batal sebelum jadwal dimulai; saldo & kuota voucher kembali otomatis.'",
  );

  ensureColumn(db, 'bookings', 'booking_code', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'bookings', 'purpose', 'TEXT');

  return db;
}

function seedSandboxInTx(db: Database, sandboxId: string, passwordHash: string): void {
  const now = new Date().toISOString();

  db.query('DELETE FROM wallet_transactions WHERE sandbox_id = ?').run(sandboxId);
  db.query('DELETE FROM notifications WHERE sandbox_id = ?').run(sandboxId);
  db.query('DELETE FROM bookings WHERE sandbox_id = ?').run(sandboxId);
  db.query('DELETE FROM vouchers WHERE sandbox_id = ?').run(sandboxId);
  db.query('DELETE FROM spaces WHERE sandbox_id = ?').run(sandboxId);
  db.query('DELETE FROM users WHERE sandbox_id = ?').run(sandboxId);

  const insertUser = db.query(`
    INSERT INTO users (sandbox_id, id, name, email, password_hash, role, wallet_balance, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const user of SEED_USERS) {
    insertUser.run(
      sandboxId,
      user.id,
      user.name,
      user.email,
      passwordHash,
      user.role,
      user.walletBalance,
      now,
    );
    if (user.role === 'MEMBER' && user.walletBalance > 0) {
      insertWalletTransaction(db, {
        id: `wtx-init-${user.id}`,
        sandboxId,
        userId: user.id,
        bookingId: null,
        type: 'INITIAL_CREDIT',
        amount: user.walletBalance,
        balanceAfter: user.walletBalance,
        description: 'Saldo awal akun Member',
        createdAt: now,
      });
    }
  }

  const insertSpace = db.query(`
    INSERT INTO spaces (
      sandbox_id, id, display_order, name, city, address, capacity, hourly_rate,
      facilities, description, category, floor, rating, review_count,
      operating_hours, image_url, cancellation_policy
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const space of SEED_SPACES) {
    insertSpace.run(
      sandboxId,
      space.id,
      space.displayOrder,
      space.name,
      space.city,
      space.address,
      space.capacity,
      space.hourlyRate,
      JSON.stringify(space.facilities),
      space.description,
      space.category,
      space.floor,
      space.rating,
      space.reviewCount,
      space.operatingHours,
      space.imageUrl,
      space.cancellationPolicy,
    );
  }

  const insertVoucher = db.query(`
    INSERT INTO vouchers (sandbox_id, code, type, value, min_spend, quota, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const voucher of SEED_VOUCHERS) {
    insertVoucher.run(
      sandboxId,
      voucher.code,
      voucher.type,
      voucher.value,
      voucher.minSpend,
      voucher.quota,
      voucher.expiresAt,
    );
  }

  db.query(`
    INSERT INTO sandboxes (sandbox_id, seeded_at)
    VALUES (?, ?)
    ON CONFLICT(sandbox_id) DO UPDATE SET seeded_at = excluded.seeded_at
  `).run(sandboxId, now);
}

export async function resetSandbox(db: Database, sandboxId: string): Promise<void> {
  const passwordHash = await getSeedPasswordHash(SEED_PASSWORD);
  const tx = db.transaction(() => {
    seedSandboxInTx(db, sandboxId, passwordHash);
  });
  tx();
}

export async function ensureSandboxSeeded(db: Database, sandboxId: string): Promise<void> {
  const existing = db
    .query<{ sandbox_id: string }, [string]>('SELECT sandbox_id FROM sandboxes WHERE sandbox_id = ?')
    .get(sandboxId);
  if (existing) return;

  const passwordHash = await getSeedPasswordHash(SEED_PASSWORD);
  const tx = db.transaction(() => {
    const doubleCheck = db
      .query<{ sandbox_id: string }, [string]>('SELECT sandbox_id FROM sandboxes WHERE sandbox_id = ?')
      .get(sandboxId);
    if (doubleCheck) return;
    seedSandboxInTx(db, sandboxId, passwordHash);
  });
  tx();
}

export function pruneStaleSandboxes(db: Database, ttlHours = 24): number {
  const cutoff = new Date(Date.now() - ttlHours * 60 * 60 * 1000).toISOString();
  const staleRows = db
    .query<{ sandbox_id: string }, [string]>(
      "SELECT sandbox_id FROM sandboxes WHERE sandbox_id != 'default' AND seeded_at < ?",
    )
    .all(cutoff);

  if (staleRows.length === 0) {
    return 0;
  }

  const tables = [
    'wallet_transactions',
    'notifications',
    'bookings',
    'vouchers',
    'spaces',
    'users',
    'sandboxes',
  ] as const;
  const tx = db.transaction((ids: string[]) => {
    for (const table of tables) {
      const stmt = db.query(`DELETE FROM ${table} WHERE sandbox_id = ?`);
      for (const id of ids) {
        stmt.run(id);
      }
    }
  });

  tx(staleRows.map((row) => row.sandbox_id));
  db.exec('PRAGMA wal_checkpoint(PASSIVE);');
  return staleRows.length;
}
