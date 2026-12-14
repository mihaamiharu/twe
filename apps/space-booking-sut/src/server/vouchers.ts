import type { Database } from 'bun:sqlite';
import type { VoucherType } from './types';
import { formatRupiah, type FieldErrors } from './validation';

export interface VoucherRow {
  code: string;
  type: VoucherType;
  value: number;
  min_spend: number;
  quota: number;
  expires_at: string;
}

export type VoucherValidationResult =
  | {
      ok: true;
      voucher: VoucherRow;
      discount: number;
    }
  | {
      ok: false;
      status: 422;
      message: string;
      errors: FieldErrors;
    };

export function validateAndCalculateVoucher(
  db: Database,
  sandboxId: string,
  normalizedVoucherCode: string,
  subtotal: number,
): VoucherValidationResult {
  const voucher = db
    .query<VoucherRow, [string, string]>(
      'SELECT code, type, value, min_spend, quota, expires_at FROM vouchers WHERE sandbox_id = ? AND code = ?',
    )
    .get(sandboxId, normalizedVoucherCode);

  if (!voucher) {
    return {
      ok: false,
      status: 422,
      message: 'Kode voucher tidak ditemukan.',
      errors: { voucherCode: ['Kode voucher tidak ditemukan.'] },
    };
  }

  if (new Date(voucher.expires_at).getTime() < Date.now()) {
    return {
      ok: false,
      status: 422,
      message: 'Voucher sudah kedaluwarsa.',
      errors: { voucherCode: ['Voucher sudah kedaluwarsa.'] },
    };
  }

  if (voucher.quota <= 0) {
    return {
      ok: false,
      status: 422,
      message: 'Kuota voucher sudah habis.',
      errors: { voucherCode: ['Kuota voucher sudah habis.'] },
    };
  }

  if (subtotal < voucher.min_spend) {
    const msg = `Minimal transaksi untuk voucher ini ${formatRupiah(voucher.min_spend)}.`;
    return {
      ok: false,
      status: 422,
      message: msg,
      errors: { voucherCode: [msg] },
    };
  }

  const discount =
    voucher.type === 'PERCENT'
      ? Math.floor((subtotal * voucher.value) / 100)
      : Math.min(voucher.value, subtotal);

  return {
    ok: true,
    voucher,
    discount,
  };
}
