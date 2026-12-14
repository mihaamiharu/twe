export type UserRole = 'MEMBER' | 'APPROVER';

export type BookingStatus = 'PENDING_APPROVAL' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export type VoucherType = 'PERCENT' | 'FIXED';

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_PENDING_APPROVAL'
  | 'BOOKING_APPROVED'
  | 'BOOKING_REJECTED'
  | 'BOOKING_CANCELLED';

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
  bookedSlots?: BookedSlot[];
}

export interface BookingItem {
  id: string;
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

export interface AppVariables {
  sandboxId: string;
  authUser?: PublicUser;
}

export interface AppEnv {
  Variables: AppVariables;
}
