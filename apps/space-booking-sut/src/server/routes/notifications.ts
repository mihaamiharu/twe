import type { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { createRequireAuth, getAuthUserOrFail } from '../middleware';
import type { AppEnv, NotificationItem, NotificationType } from '../types';
import { jsonError } from '../validation';

interface NotificationRow {
  id: string;
  user_id: string;
  booking_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

function mapNotificationRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    bookingId: row.booking_id,
    type: row.type,
    title: row.title,
    message: row.message,
    isRead: row.is_read === 1,
    createdAt: row.created_at,
  };
}

export function createNotificationsRoutes(db: Database): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const requireAuth = createRequireAuth(db);

  routes.get('/notifications', requireAuth, (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);

    const rows = db
      .query<NotificationRow, [string, string]>(
        `SELECT id, user_id, booking_id, type, title, message, is_read, created_at
         FROM notifications
         WHERE sandbox_id = ? AND user_id = ?
         ORDER BY created_at DESC, rowid DESC`,
      )
      .all(sandboxId, authUser.id);

    const items = rows.map(mapNotificationRow);
    const unreadCount = items.filter((item) => !item.isRead).length;

    return c.json({ items, unreadCount }, 200);
  });

  routes.patch('/notifications/:id/read', requireAuth, (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const notificationId = c.req.param('id');

    const row = db
      .query<NotificationRow, [string, string]>(
        `SELECT id, user_id, booking_id, type, title, message, is_read, created_at
         FROM notifications
         WHERE sandbox_id = ? AND id = ?`,
      )
      .get(sandboxId, notificationId);

    if (!row) {
      return jsonError(c, 404, 'Notifikasi tidak ditemukan.');
    }

    if (row.user_id !== authUser.id) {
      return jsonError(
        c,
        403,
        'Akses ditolak. Kamu tidak bisa mengubah notifikasi milik akun lain.',
      );
    }

    db.query(
      'UPDATE notifications SET is_read = 1 WHERE sandbox_id = ? AND id = ?',
    ).run(sandboxId, notificationId);

    return c.json(
      mapNotificationRow({
        ...row,
        is_read: 1,
      }),
      200,
    );
  });

  return routes;
}
