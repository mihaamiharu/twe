import type { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { createRequireAuth, getAuthUserOrFail } from '../middleware';
import type { AppEnv, WalletTransactionItem, WalletTransactionType } from '../types';

interface WalletTxRow {
  id: string;
  user_id: string;
  booking_id: string | null;
  type: WalletTransactionType;
  amount: number;
  balance_after: number;
  description: string;
  created_at: string;
}

function mapWalletTxRow(row: WalletTxRow): WalletTransactionItem {
  return {
    id: row.id,
    userId: row.user_id,
    bookingId: row.booking_id,
    type: row.type,
    amount: row.amount,
    balanceAfter: row.balance_after,
    description: row.description,
    createdAt: row.created_at,
  };
}

export function createWalletRoutes(db: Database): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const requireAuth = createRequireAuth(db);

  routes.get('/wallet/transactions', requireAuth, (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);

    const rows = db
      .query<WalletTxRow, [string, string]>(
        `SELECT id, user_id, booking_id, type, amount, balance_after, description, created_at
         FROM wallet_transactions
         WHERE sandbox_id = ? AND user_id = ?
         ORDER BY created_at DESC, rowid DESC`,
      )
      .all(sandboxId, authUser.id);

    return c.json(
      {
        balance: authUser.walletBalance,
        items: rows.map(mapWalletTxRow),
      },
      200,
    );
  });

  return routes;
}
