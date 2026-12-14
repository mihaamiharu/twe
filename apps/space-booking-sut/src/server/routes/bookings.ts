import type { Database } from 'bun:sqlite';
import { Hono, type Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { insertWalletTransaction } from '../db';
import { createRequireAuth, getAuthUserOrFail, requireRole, wantsHtml } from '../middleware';
import { APPROVAL_THRESHOLD } from '../seed';
import type { AppEnv, BookingItem, BookingStatus, NotificationType } from '../types';
import {
  formatRupiah,
  isPastDate,
  isValidDateString,
  jsonError,
  parseJsonBody,
  parseTimeToMinutes,
  type FieldErrors,
} from '../validation';
import { validateAndCalculateVoucher } from '../vouchers';

const VALID_BOOKING_STATUSES: readonly BookingStatus[] = [
  'PENDING_APPROVAL',
  'CONFIRMED',
  'REJECTED',
  'CANCELLED',
];

const MAX_PURPOSE_LENGTH = 200;

interface SpaceLookupRow {
  id: string;
  name: string;
  city: string;
  capacity: number;
  hourly_rate: number;
}

interface BookingJoinRow {
  id: string;
  booking_code: string;
  space_id: string;
  space_name: string;
  space_city: string;
  user_id: string;
  user_name: string;
  user_email: string;
  date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  purpose: string | null;
  subtotal: number;
  discount: number;
  total_amount: number;
  voucher_code: string | null;
  status: BookingStatus;
  rejection_reason: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

type TxResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: ContentfulStatusCode; message: string; errors?: FieldErrors };

function mapBookingRow(row: BookingJoinRow): BookingItem {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    spaceId: row.space_id,
    spaceName: row.space_name,
    spaceCity: row.space_city,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    attendees: row.attendees,
    purpose: row.purpose,
    subtotal: row.subtotal,
    discount: row.discount,
    totalAmount: row.total_amount,
    voucherCode: row.voucher_code,
    status: row.status,
    rejectionReason: row.rejection_reason,
    approvedBy: row.approved_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BOOKING_JOIN_SELECT = `
  SELECT
    b.id, b.booking_code, b.space_id, s.name AS space_name, s.city AS space_city,
    b.user_id, u.name AS user_name, u.email AS user_email,
    b.date, b.start_time, b.end_time, b.attendees, b.purpose,
    b.subtotal, b.discount, b.total_amount, b.voucher_code,
    b.status, b.rejection_reason, b.approved_by, b.created_at, b.updated_at
  FROM bookings b
  JOIN spaces s ON s.sandbox_id = b.sandbox_id AND s.id = b.space_id
  JOIN users u ON u.sandbox_id = b.sandbox_id AND u.id = b.user_id
`;

function getBookingDetail(db: Database, sandboxId: string, bookingId: string): BookingItem | null {
  const row = db
    .query<BookingJoinRow, [string, string]>(
      `${BOOKING_JOIN_SELECT}
       WHERE b.sandbox_id = ? AND b.id = ?`,
    )
    .get(sandboxId, bookingId);

  return row ? mapBookingRow(row) : null;
}

function rollbackBookingPaymentAndVoucher(
  db: Database,
  sandboxId: string,
  booking: BookingItem,
  refundType: 'BOOKING_REFUND_CANCEL' | 'BOOKING_REFUND_REJECT',
  description: string,
  createdAt: string,
): string {
  db.query(
    'UPDATE users SET wallet_balance = wallet_balance + ? WHERE sandbox_id = ? AND id = ?',
  ).run(booking.totalAmount, sandboxId, booking.userId);

  const updatedUser = db
    .query<{ wallet_balance: number }, [string, string]>(
      'SELECT wallet_balance FROM users WHERE sandbox_id = ? AND id = ?',
    )
    .get(sandboxId, booking.userId);

  insertWalletTransaction(db, {
    sandboxId,
    userId: booking.userId,
    bookingId: booking.id,
    type: refundType,
    amount: booking.totalAmount,
    balanceAfter: updatedUser?.wallet_balance ?? booking.totalAmount,
    description,
    createdAt,
  });

  if (booking.voucherCode) {
    db.query(
      'UPDATE vouchers SET quota = quota + 1 WHERE sandbox_id = ? AND code = ?',
    ).run(sandboxId, booking.voucherCode);
  }

  return booking.voucherCode
    ? `Saldo ${formatRupiah(booking.totalAmount)} dan kuota voucher sudah dikembalikan.`
    : `Saldo ${formatRupiah(booking.totalAmount)} sudah dikembalikan.`;
}

function insertNotification(
  db: Database,
  params: {
    sandboxId: string;
    userId: string;
    bookingId: string;
    type: NotificationType;
    title: string;
    message: string;
    createdAt: string;
  },
): void {
  const id = `ntf-${crypto.randomUUID()}`;
  db.query(
    `INSERT INTO notifications (sandbox_id, id, user_id, booking_id, type, title, message, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(
    params.sandboxId,
    id,
    params.userId,
    params.bookingId,
    params.type,
    params.title,
    params.message,
    params.createdAt,
  );
}

export function createBookingsRoutes(
  db: Database,
  serveSpa?: (c: Context<AppEnv>) => Response,
): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const requireAuth = createRequireAuth(db);

  // GET /bookings — browser navigation serves SPA, API returns JSON
  routes.get('/bookings', async (c, next) => {
    if (serveSpa && wantsHtml(c.req.raw)) {
      return serveSpa(c);
    }
    return requireAuth(c, next);
  }, (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const statusFilter = c.req.query('status')?.trim() ?? '';
    const q = c.req.query('q')?.trim() ?? '';

    if (
      statusFilter.length > 0 &&
      !VALID_BOOKING_STATUSES.includes(statusFilter as BookingStatus)
    ) {
      return jsonError(c, 422, 'Filter status booking tidak valid.', {
        status: [`Status harus salah satu dari: ${VALID_BOOKING_STATUSES.join(', ')}.`],
      });
    }

    const conditions = ['b.sandbox_id = ?'];
    const params: string[] = [sandboxId];

    if (authUser.role === 'MEMBER') {
      conditions.push('b.user_id = ?');
      params.push(authUser.id);
    }

    if (statusFilter.length > 0) {
      conditions.push('b.status = ?');
      params.push(statusFilter);
    }

    if (q.length > 0) {
      conditions.push(
        `(LOWER(b.booking_code) LIKE LOWER(?) OR LOWER(s.name) LIKE LOWER(?) OR LOWER(s.city) LIKE LOWER(?) OR LOWER(u.name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?) OR LOWER(COALESCE(b.purpose, '')) LIKE LOWER(?))`,
      );
      const pattern = `%${q}%`;
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const rows = db
      .query<BookingJoinRow, string[]>(
        `${BOOKING_JOIN_SELECT}
         WHERE ${conditions.join(' AND ')}
         ORDER BY b.created_at DESC, b.rowid DESC`,
      )
      .all(...params);

    return c.json({ items: rows.map(mapBookingRow) }, 200);
  });

  // POST /bookings — MEMBER only
  routes.post('/bookings', requireAuth, requireRole('MEMBER'), async (c) => {
    const parsed = await parseJsonBody(c);
    if (!parsed.ok) {
      return jsonError(c, 422, 'Format JSON tidak valid.');
    }

    const { spaceId, date, startTime, endTime, attendees, voucherCode, purpose } = parsed.data;
    const errors: FieldErrors = {};

    const cleanSpaceId = typeof spaceId === 'string' ? spaceId.trim() : '';
    const cleanDate = typeof date === 'string' ? date.trim() : '';
    const cleanStartTime = typeof startTime === 'string' ? startTime.trim() : '';
    const cleanEndTime = typeof endTime === 'string' ? endTime.trim() : '';

    if (!cleanSpaceId) {
      errors.spaceId = ['Ruang wajib dipilih.'];
    }

    if (!cleanDate || !isValidDateString(cleanDate)) {
      errors.date = ['Tanggal booking wajib diisi dengan format YYYY-MM-DD yang valid.'];
    } else if (isPastDate(cleanDate)) {
      errors.date = ['Tanggal booking tidak boleh di masa lalu.'];
    }

    const startMinutes = parseTimeToMinutes(cleanStartTime);
    const endMinutes = parseTimeToMinutes(cleanEndTime);

    if (startMinutes === null) {
      errors.startTime = ['Jam mulai wajib diisi dengan format HH:MM yang valid.'];
    }
    if (endMinutes === null) {
      errors.endTime = ['Jam selesai wajib diisi dengan format HH:MM yang valid.'];
    }
    if (startMinutes !== null && endMinutes !== null && endMinutes <= startMinutes) {
      errors.endTime = ['Jam selesai harus lebih besar dari jam mulai.'];
    }

    const parsedAttendees =
      typeof attendees === 'number' && Number.isInteger(attendees) ? attendees : null;
    if (parsedAttendees === null || parsedAttendees < 1) {
      errors.attendees = ['Jumlah peserta harus bilangan bulat minimal 1.'];
    }

    let normalizedVoucherCode: string | null = null;
    if (voucherCode !== undefined && voucherCode !== null) {
      if (typeof voucherCode !== 'string') {
        errors.voucherCode = ['Kode voucher harus berupa teks.'];
      } else {
        const trimmed = voucherCode.trim().toUpperCase();
        normalizedVoucherCode = trimmed.length > 0 ? trimmed : null;
      }
    }

    let cleanPurpose: string | null = null;
    if (purpose !== undefined && purpose !== null) {
      if (typeof purpose !== 'string') {
        errors.purpose = ['Keperluan meeting harus berupa teks.'];
      } else {
        const trimmed = purpose.trim();
        if (trimmed.length > MAX_PURPOSE_LENGTH) {
          errors.purpose = [`Keperluan meeting maksimal ${MAX_PURPOSE_LENGTH} karakter.`];
        } else {
          cleanPurpose = trimmed.length > 0 ? trimmed : null;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return jsonError(c, 422, 'Validasi booking gagal.', errors);
    }

    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);

    const space = db
      .query<SpaceLookupRow, [string, string]>(
        'SELECT id, name, city, capacity, hourly_rate FROM spaces WHERE sandbox_id = ? AND id = ?',
      )
      .get(sandboxId, cleanSpaceId);

    if (!space) {
      return jsonError(c, 404, 'Ruang tidak ditemukan.');
    }

    if (parsedAttendees! > space.capacity) {
      return jsonError(c, 422, 'Jumlah peserta melebihi kapasitas ruang.', {
        attendees: [`Jumlah peserta maksimal untuk ${space.name} adalah ${space.capacity} orang.`],
      });
    }

    const durationHours = (endMinutes! - startMinutes!) / 60;
    const subtotal = Math.round(durationHours * space.hourly_rate);

    const tx = db.transaction((): TxResult<BookingItem> => {
      // 1. Anti double-booking check (409)
      const conflict = db
        .query<{ id: string }, [string, string, string, string, string]>(
          `SELECT id FROM bookings
           WHERE sandbox_id = ? AND space_id = ? AND date = ?
             AND status IN ('PENDING_APPROVAL', 'CONFIRMED')
             AND start_time < ? AND end_time > ?
           LIMIT 1`,
        )
        .get(sandboxId, space.id, cleanDate, cleanEndTime, cleanStartTime);

      if (conflict) {
        return {
          ok: false,
          status: 409,
          message: 'Slot jam ini sudah dibooking. Coba pilih jam lain.',
        };
      }

      // 2. Validate voucher via shared helper (422)
      let discount = 0;
      let appliedVoucherCode: string | null = null;

      if (normalizedVoucherCode) {
        const voucherResult = validateAndCalculateVoucher(
          db,
          sandboxId,
          normalizedVoucherCode,
          subtotal,
        );
        if (!voucherResult.ok) {
          return voucherResult;
        }
        discount = voucherResult.discount;
        appliedVoucherCode = voucherResult.voucher.code;
      }

      const totalAmount = Math.max(0, subtotal - discount);

      // 3. Check fresh wallet balance (422)
      const userRow = db
        .query<{ wallet_balance: number }, [string, string]>(
          'SELECT wallet_balance FROM users WHERE sandbox_id = ? AND id = ?',
        )
        .get(sandboxId, authUser.id);

      if (!userRow || userRow.wallet_balance < totalAmount) {
        return {
          ok: false,
          status: 422,
          message: 'Saldo wallet belum cukup untuk booking ini.',
          errors: {
            walletBalance: [
              `Saldo kamu (${formatRupiah(userRow?.wallet_balance ?? 0)}) belum cukup untuk total ${formatRupiah(totalAmount)}.`,
            ],
          },
        };
      }

      const newWalletBalance = userRow.wallet_balance - totalAmount;

      // 4. Atomic wallet deduction + voucher quota decrement
      db.query(
        'UPDATE users SET wallet_balance = ? WHERE sandbox_id = ? AND id = ?',
      ).run(newWalletBalance, sandboxId, authUser.id);

      if (appliedVoucherCode) {
        db.query(
          'UPDATE vouchers SET quota = quota - 1 WHERE sandbox_id = ? AND code = ?',
        ).run(sandboxId, appliedVoucherCode);
      }

      // 5. Determine initial status by threshold & insert booking + wallet ledger
      const status: BookingStatus =
        totalAmount >= APPROVAL_THRESHOLD ? 'PENDING_APPROVAL' : 'CONFIRMED';

      const bookingId = `bkg-${crypto.randomUUID()}`;
      const bookingCode = `BK-${bookingId.replace(/^bkg?-/, '').slice(0, 6).toUpperCase()}`;
      const now = new Date().toISOString();

      db.query(
        `INSERT INTO bookings (
           sandbox_id, id, booking_code, space_id, user_id, date, start_time, end_time, attendees,
           purpose, subtotal, discount, total_amount, voucher_code, status, rejection_reason,
           approved_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
      ).run(
        sandboxId,
        bookingId,
        bookingCode,
        space.id,
        authUser.id,
        cleanDate,
        cleanStartTime,
        cleanEndTime,
        parsedAttendees!,
        cleanPurpose,
        subtotal,
        discount,
        totalAmount,
        appliedVoucherCode,
        status,
        now,
        now,
      );

      insertWalletTransaction(db, {
        sandboxId,
        userId: authUser.id,
        bookingId,
        type: 'BOOKING_DEBIT',
        amount: -totalAmount,
        balanceAfter: newWalletBalance,
        description: `Booking ${bookingCode} — ${space.name}`,
        createdAt: now,
      });

      // 6. Create notifications
      if (status === 'CONFIRMED') {
        insertNotification(db, {
          sandboxId,
          userId: authUser.id,
          bookingId,
          type: 'BOOKING_CONFIRMED',
          title: 'Booking Dikonfirmasi',
          message: `Booking ${space.name} (${cleanDate}, ${cleanStartTime}–${cleanEndTime}) senilai ${formatRupiah(totalAmount)} sudah dikonfirmasi.`,
          createdAt: now,
        });
      } else {
        insertNotification(db, {
          sandboxId,
          userId: authUser.id,
          bookingId,
          type: 'BOOKING_PENDING_APPROVAL',
          title: 'Menunggu Persetujuan',
          message: `Booking ${space.name} (${cleanDate}, ${cleanStartTime}–${cleanEndTime}) senilai ${formatRupiah(totalAmount)} lagi menunggu persetujuan Approver.`,
          createdAt: now,
        });

        const approvers = db
          .query<{ id: string }, [string]>(
            "SELECT id FROM users WHERE sandbox_id = ? AND role = 'APPROVER'",
          )
          .all(sandboxId);

        for (const approver of approvers) {
          insertNotification(db, {
            sandboxId,
            userId: approver.id,
            bookingId,
            type: 'BOOKING_PENDING_APPROVAL',
            title: 'Pengajuan Approval Baru',
            message: `${authUser.name} mengajukan booking ${space.name} (${cleanDate}, ${cleanStartTime}–${cleanEndTime}) senilai ${formatRupiah(totalAmount)}.`,
            createdAt: now,
          });
        }
      }

      const created = getBookingDetail(db, sandboxId, bookingId);
      if (!created) {
        return { ok: false, status: 500, message: 'Gagal memuat booking yang baru dibuat.' };
      }

      return { ok: true, data: created };
    });

    const result = tx();
    if (!result.ok) {
      return jsonError(c, result.status, result.message, result.errors);
    }

    return c.json(result.data, 201);
  });

  // GET /bookings/:id — owner MEMBER or APPROVER (IDOR -> 403)
  routes.get('/bookings/:id', requireAuth, (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const bookingId = c.req.param('id');

    const booking = getBookingDetail(db, sandboxId, bookingId);
    if (!booking) {
      return jsonError(c, 404, 'Booking tidak ditemukan.');
    }

    if (authUser.role === 'MEMBER' && booking.userId !== authUser.id) {
      return jsonError(c, 403, 'Akses ditolak. Kamu tidak bisa melihat booking milik akun lain.');
    }

    return c.json(booking, 200);
  });

  // POST & PATCH /bookings/:id/cancel — owner MEMBER only
  const cancelHandler = (c: Context<AppEnv>) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const bookingId = c.req.param('id') ?? '';

    const tx = db.transaction((): TxResult<BookingItem> => {
      const booking = getBookingDetail(db, sandboxId, bookingId);
      if (!booking) {
        return { ok: false, status: 404, message: 'Booking tidak ditemukan.' };
      }

      if (booking.userId !== authUser.id) {
        return {
          ok: false,
          status: 403,
          message: 'Akses ditolak. Kamu hanya bisa membatalkan booking milikmu sendiri.',
        };
      }

      if (booking.status !== 'PENDING_APPROVAL' && booking.status !== 'CONFIRMED') {
        return {
          ok: false,
          status: 409,
          message: `Booking dengan status ${booking.status} tidak dapat dibatalkan.`,
        };
      }

      const now = new Date().toISOString();
      db.query(
        `UPDATE bookings SET status = 'CANCELLED', updated_at = ? WHERE sandbox_id = ? AND id = ?`,
      ).run(now, sandboxId, booking.id);

      // Refund wallet, record ledger & restore voucher quota if used
      const refundCopy = rollbackBookingPaymentAndVoucher(
        db,
        sandboxId,
        booking,
        'BOOKING_REFUND_CANCEL',
        `Refund pembatalan ${booking.bookingCode} — ${booking.spaceName}`,
        now,
      );

      insertNotification(db, {
        sandboxId,
        userId: booking.userId,
        bookingId: booking.id,
        type: 'BOOKING_CANCELLED',
        title: 'Booking Dibatalkan',
        message: `Booking ${booking.spaceName} (${booking.date}, ${booking.startTime}–${booking.endTime}) dibatalkan. ${refundCopy}`,
        createdAt: now,
      });

      const updated = getBookingDetail(db, sandboxId, booking.id)!;
      return { ok: true, data: updated };
    });

    const result = tx();
    if (!result.ok) {
      return jsonError(c, result.status, result.message, result.errors);
    }

    return c.json(result.data, 200);
  };

  routes.post('/bookings/:id/cancel', requireAuth, requireRole('MEMBER'), cancelHandler);
  routes.patch('/bookings/:id/cancel', requireAuth, requireRole('MEMBER'), cancelHandler);

  // POST /bookings/:id/approve — APPROVER only
  routes.post('/bookings/:id/approve', requireAuth, requireRole('APPROVER'), (c) => {
    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const bookingId = c.req.param('id');

    const tx = db.transaction((): TxResult<BookingItem> => {
      const booking = getBookingDetail(db, sandboxId, bookingId);
      if (!booking) {
        return { ok: false, status: 404, message: 'Booking tidak ditemukan.' };
      }

      if (booking.status !== 'PENDING_APPROVAL') {
        return {
          ok: false,
          status: 409,
          message: `Booking dengan status ${booking.status} tidak dapat disetujui.`,
        };
      }

      const now = new Date().toISOString();
      db.query(
        `UPDATE bookings SET status = 'CONFIRMED', approved_by = ?, updated_at = ?
         WHERE sandbox_id = ? AND id = ?`,
      ).run(authUser.id, now, sandboxId, booking.id);

      insertNotification(db, {
        sandboxId,
        userId: booking.userId,
        bookingId: booking.id,
        type: 'BOOKING_APPROVED',
        title: 'Booking Disetujui',
        message: `Booking ${booking.spaceName} (${booking.date}, ${booking.startTime}–${booking.endTime}) sudah disetujui Approver.`,
        createdAt: now,
      });

      const updated = getBookingDetail(db, sandboxId, booking.id)!;
      return { ok: true, data: updated };
    });

    const result = tx();
    if (!result.ok) {
      return jsonError(c, result.status, result.message, result.errors);
    }

    return c.json(result.data, 200);
  });

  // POST /bookings/:id/reject — APPROVER only, mandatory reason, atomic rollback
  routes.post('/bookings/:id/reject', requireAuth, requireRole('APPROVER'), async (c) => {
    const parsed = await parseJsonBody(c);
    if (!parsed.ok) {
      return jsonError(c, 422, 'Format JSON tidak valid.');
    }

    const rawReason = parsed.data.reason;
    const cleanReason = typeof rawReason === 'string' ? rawReason.trim() : '';
    if (!cleanReason) {
      return jsonError(c, 422, 'Alasan penolakan wajib diisi.', {
        reason: ['Alasan penolakan wajib diisi.'],
      });
    }

    const sandboxId = c.get('sandboxId');
    const authUser = getAuthUserOrFail(c);
    const bookingId = c.req.param('id');

    const tx = db.transaction((): TxResult<BookingItem> => {
      const booking = getBookingDetail(db, sandboxId, bookingId);
      if (!booking) {
        return { ok: false, status: 404, message: 'Booking tidak ditemukan.' };
      }

      if (booking.status !== 'PENDING_APPROVAL') {
        return {
          ok: false,
          status: 409,
          message: `Booking dengan status ${booking.status} tidak dapat ditolak.`,
        };
      }

      const now = new Date().toISOString();
      db.query(
        `UPDATE bookings
         SET status = 'REJECTED', rejection_reason = ?, approved_by = ?, updated_at = ?
         WHERE sandbox_id = ? AND id = ?`,
      ).run(cleanReason, authUser.id, now, sandboxId, booking.id);

      // Refund wallet, record ledger & restore voucher quota if used
      const refundCopy = rollbackBookingPaymentAndVoucher(
        db,
        sandboxId,
        booking,
        'BOOKING_REFUND_REJECT',
        `Refund penolakan ${booking.bookingCode} — ${booking.spaceName}`,
        now,
      );

      insertNotification(db, {
        sandboxId,
        userId: booking.userId,
        bookingId: booking.id,
        type: 'BOOKING_REJECTED',
        title: 'Booking Ditolak',
        message: `Booking ${booking.spaceName} (${booking.date}, ${booking.startTime}–${booking.endTime}) ditolak. Alasan: ${cleanReason}. ${refundCopy}`,
        createdAt: now,
      });

      const updated = getBookingDetail(db, sandboxId, booking.id)!;
      return { ok: true, data: updated };
    });

    const result = tx();
    if (!result.ok) {
      return jsonError(c, result.status, result.message, result.errors);
    }

    return c.json(result.data, 200);
  });

  return routes;
}
