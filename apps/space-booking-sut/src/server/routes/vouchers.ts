import type { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { createRequireAuth } from '../middleware';
import { APPROVAL_THRESHOLD } from '../seed';
import type { AppEnv, VoucherPreviewResponse } from '../types';
import {
  jsonError,
  parseJsonBody,
  parseTimeToMinutes,
  type FieldErrors,
} from '../validation';
import { validateAndCalculateVoucher } from '../vouchers';

interface SpaceRateRow {
  id: string;
  hourly_rate: number;
}

export function createVouchersRoutes(db: Database): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  const requireAuth = createRequireAuth(db);

  routes.post('/vouchers/preview', requireAuth, async (c) => {
    const parsed = await parseJsonBody(c);
    if (!parsed.ok) {
      return jsonError(c, 422, 'Format JSON tidak valid.');
    }

    const { spaceId, startTime, endTime, voucherCode } = parsed.data;
    const errors: FieldErrors = {};

    const cleanSpaceId = typeof spaceId === 'string' ? spaceId.trim() : '';
    const cleanStartTime = typeof startTime === 'string' ? startTime.trim() : '';
    const cleanEndTime = typeof endTime === 'string' ? endTime.trim() : '';

    if (!cleanSpaceId) {
      errors.spaceId = ['Ruang wajib dipilih.'];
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

    let normalizedVoucherCode = '';
    if (typeof voucherCode !== 'string' || voucherCode.trim().length === 0) {
      errors.voucherCode = ['Kode voucher wajib diisi.'];
    } else {
      normalizedVoucherCode = voucherCode.trim().toUpperCase();
    }

    if (Object.keys(errors).length > 0) {
      return jsonError(c, 422, 'Validasi pratinjau voucher gagal.', errors);
    }

    const sandboxId = c.get('sandboxId');
    const space = db
      .query<SpaceRateRow, [string, string]>(
        'SELECT id, hourly_rate FROM spaces WHERE sandbox_id = ? AND id = ?',
      )
      .get(sandboxId, cleanSpaceId);

    if (!space) {
      return jsonError(c, 404, 'Ruang tidak ditemukan.');
    }

    const hours = (endMinutes! - startMinutes!) / 60;
    const subtotal = Math.round(hours * space.hourly_rate);

    const validation = validateAndCalculateVoucher(db, sandboxId, normalizedVoucherCode, subtotal);
    if (!validation.ok) {
      return jsonError(c, validation.status, validation.message, validation.errors);
    }

    const totalAmount = Math.max(0, subtotal - validation.discount);
    const response: VoucherPreviewResponse = {
      valid: true,
      voucher: {
        code: validation.voucher.code,
        type: validation.voucher.type,
        value: validation.voucher.value,
        minSpend: validation.voucher.min_spend,
        remainingQuota: validation.voucher.quota,
      },
      hours,
      subtotal,
      discount: validation.discount,
      totalAmount,
      requiresApproval: totalAmount >= APPROVAL_THRESHOLD,
    };

    return c.json(response, 200);
  });

  return routes;
}
