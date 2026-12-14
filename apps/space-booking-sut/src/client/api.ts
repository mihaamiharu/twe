export type UserRole = 'MEMBER' | 'APPROVER';
export type BookingStatus = 'PENDING_APPROVAL' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
export type VoucherType = 'PERCENT' | 'FIXED';
export type SpaceSortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'capacity_desc'
  | 'rating_desc';
export type WalletTransactionType =
  | 'INITIAL_CREDIT'
  | 'BOOKING_DEBIT'
  | 'BOOKING_REFUND_CANCEL'
  | 'BOOKING_REFUND_REJECT';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  walletBalance: number;
}

export interface BookedSlot {
  startTime: string;
  endTime: string;
  status: 'PENDING_APPROVAL' | 'CONFIRMED';
}

export interface SpaceItem {
  id: string;
  name: string;
  city: string;
  address: string;
  capacity: number;
  hourlyRate: number;
  facilities: string[];
  description: string;
  category: string;
  floor: string;
  rating: number;
  reviewCount: number;
  operatingHours: string;
  imageUrl: string;
  cancellationPolicy: string;
  bookedSlots?: BookedSlot[];
}

export interface SpacesListResponse {
  items: SpaceItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BookingItem {
  id: string;
  bookingCode: string;
  spaceId: string;
  spaceName: string;
  spaceCity: string;
  userId: string;
  userName: string;
  userEmail: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose: string | null;
  subtotal: number;
  discount: number;
  totalAmount: number;
  voucherCode: string | null;
  status: BookingStatus;
  rejectionReason: string | null;
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VoucherPreviewResponse {
  valid: boolean;
  voucher: {
    code: string;
    type: VoucherType;
    value: number;
    minSpend: number;
    remainingQuota: number;
  };
  hours: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  requiresApproval: boolean;
}

export interface WalletTransactionItem {
  id: string;
  userId: string;
  bookingId: string | null;
  type: WalletTransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface WalletTransactionsResponse {
  balance: number;
  items: WalletTransactionItem[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  bookingId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const SANDBOX_STORAGE_KEY = 'twe_sut_sandbox_id';
const TOKEN_STORAGE_KEY = 'twe_sut_token';

/**
 * Syncs ?sandbox=<id> from URL into sessionStorage.
 * If no explicit query param was stored, reads optional server-injected
 * <meta name="twe-sandbox-id"> (from Playwright extraHTTPHeaders) without
 * ever overwriting extraHTTPHeaders with "default".
 */
export function initSandboxFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('sandbox')?.trim();
    if (fromQuery) {
      sessionStorage.setItem(SANDBOX_STORAGE_KEY, fromQuery);
      return fromQuery;
    }
  } catch {
    // Ignore storage access errors
  }
  return getExplicitSandboxId();
}

export function getExplicitSandboxId(): string | null {
  try {
    const fromSession = sessionStorage.getItem(SANDBOX_STORAGE_KEY)?.trim();
    if (fromSession) return fromSession;
  } catch {
    // Ignore storage errors
  }
  const meta = document
    .querySelector<HTMLMetaElement>('meta[name="twe-sandbox-id"]')
    ?.content?.trim();
  if (meta && meta !== 'default') {
    return meta;
  }
  return null;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.errors) {
      const firstList = Object.values(err.errors)[0];
      if (firstList && firstList[0] && firstList[0] !== err.message) {
        return `${err.message} ${firstList[0]}`;
      }
    }
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const sandboxId = getExplicitSandboxId();
  if (sandboxId) {
    headers['X-Sandbox-Id'] = sandboxId;
  }

  const token = options.token !== undefined ? options.token : getStoredToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let json: Record<string, unknown> | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    const message =
      (json && typeof json.message === 'string' && json.message) ||
      `Terjadi kendala saat menghubungi server (HTTP ${response.status}).`;
    const errors =
      json && json.errors && typeof json.errors === 'object'
        ? (json.errors as Record<string, string[]>)
        : undefined;
    throw new ApiError(response.status, message, errors);
  }

  return json as T;
}
