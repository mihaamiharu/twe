export type UserRole = 'MEMBER' | 'APPROVER';

export type BookingStatus = 'PENDING_APPROVAL' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export type VoucherType = 'PERCENT' | 'FIXED';

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_PENDING_APPROVAL'
  | 'BOOKING_APPROVED'
  | 'BOOKING_REJECTED'
  | 'BOOKING_CANCELLED';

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

export interface NotificationItem {
  id: string;
  userId: string;
  bookingId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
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

export interface VoucherPreviewResponse {
  valid: true;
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

export interface AppVariables {
  sandboxId: string;
  authUser?: PublicUser;
}

export interface AppEnv {
  Variables: AppVariables;
}
