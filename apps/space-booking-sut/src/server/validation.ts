import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export type FieldErrors = Record<string, string[]>;

export function jsonError(
  c: Context,
  status: ContentfulStatusCode,
  message: string,
  errors?: FieldErrors,
) {
  if (errors && Object.keys(errors).length > 0) {
    return c.json({ message, errors }, status);
  }
  return c.json({ message }, status);
}

export async function parseJsonBody(
  c: Context,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const body: unknown = await c.req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { ok: false };
    }
    return { ok: true, data: body as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

export function isValidSandboxId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{1,64}$/.test(value);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isPastDate(dateStr: string): boolean {
  return dateStr < getTodayDateString();
}

export function parseTimeToMinutes(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const parts = value.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function parsePositiveIntString(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return null;
  return parsed;
}

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}
