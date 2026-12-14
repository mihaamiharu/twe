import type { UserRole, VoucherType } from './types';

export const DEFAULT_SANDBOX_ID = 'default';
export const INITIAL_MEMBER_WALLET = 1_000_000;
export const APPROVAL_THRESHOLD = 500_000;
export const SEED_PASSWORD = 'Password123!';

export interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  walletBalance: number;
}

export interface SeedSpace {
  id: string;
  name: string;
  city: string;
  address: string;
  capacity: number;
  hourlyRate: number;
  facilities: string[];
  description: string;
}

export interface SeedVoucher {
  code: string;
  type: VoucherType;
  value: number;
  minSpend: number;
  quota: number;
  expiresAt: string;
}

export const SEED_USERS: readonly SeedUser[] = [
  {
    id: 'user-member-1',
    name: 'Budi Santoso',
    email: 'member1@twe.test',
    role: 'MEMBER',
    walletBalance: INITIAL_MEMBER_WALLET,
  },
  {
    id: 'user-member-2',
    name: 'Siti Rahma',
    email: 'member2@twe.test',
    role: 'MEMBER',
    walletBalance: INITIAL_MEMBER_WALLET,
  },
  {
    id: 'user-approver-1',
    name: 'Andi Wijaya',
    email: 'approver@twe.test',
    role: 'APPROVER',
    walletBalance: 0,
  },
];

export const SEED_SPACES: readonly SeedSpace[] = [
  {
    id: 'space-jkt-merdeka',
    name: 'Ruang Merdeka',
    city: 'Jakarta',
    address: 'Jl. Medan Merdeka Selatan No. 12, Jakarta Pusat',
    capacity: 6,
    hourlyRate: 150_000,
    facilities: ['Wi-Fi', 'TV 55"', 'Whiteboard'],
    description: 'Ruang meeting pas buat sprint review, standup, atau diskusi tim kecil.',
  },
  {
    id: 'space-jkt-sudirman',
    name: 'Auditorium Sudirman',
    city: 'Jakarta',
    address: 'Jl. Jend. Sudirman Kav. 52, Jakarta Selatan',
    capacity: 20,
    hourlyRate: 350_000,
    facilities: ['Wi-Fi', 'Projector', 'Sound System', 'Video Conference'],
    description: 'Aula luas buat workshop, townhall, atau sesi demo bareng seluruh tim.',
  },
  {
    id: 'space-bdg-dago',
    name: 'Studio Dago',
    city: 'Bandung',
    address: 'Jl. Ir. H. Juanda No. 88, Bandung',
    capacity: 8,
    hourlyRate: 120_000,
    facilities: ['Wi-Fi', 'Whiteboard', 'Coffee Corner'],
    description: 'Studio santai bercahaya alami, enak buat brainstorming dan kerja bareng.',
  },
  {
    id: 'space-bdg-braga',
    name: 'Boardroom Braga',
    city: 'Bandung',
    address: 'Jl. Braga No. 45, Bandung',
    capacity: 12,
    hourlyRate: 250_000,
    facilities: ['Wi-Fi', 'Smart TV', 'Video Conference'],
    description: 'Ruang meeting rapi buat presentasi klien dan planning kuartalan.',
  },
  {
    id: 'space-jog-malioboro',
    name: 'Pod Malioboro',
    city: 'Yogyakarta',
    address: 'Jl. Malioboro No. 21, Yogyakarta',
    capacity: 4,
    hourlyRate: 80_000,
    facilities: ['Wi-Fi', 'Monitor 27"'],
    description: 'Pod tenang buat 4 orang, cocok untuk fokus kerja, pair programming, atau interview.',
  },
];

/**
 * 4 seeded vouchers + 5th DDT scenario ("TIDAKADA" intentionally absent):
 * - HEMAT20: valid & active (20% off, minSpend Rp 200.000, quota 5)
 * - EXPIRED10: expired (422)
 * - HABIS50: quota 0 (422)
 * - MIN1JT: minSpend Rp 1.000.000 (422 when subtotal < 1.000.000)
 */
export const SEED_VOUCHERS: readonly SeedVoucher[] = [
  {
    code: 'HEMAT20',
    type: 'PERCENT',
    value: 20,
    minSpend: 200_000,
    quota: 5,
    expiresAt: '2099-12-31T23:59:59.000Z',
  },
  {
    code: 'EXPIRED10',
    type: 'PERCENT',
    value: 10,
    minSpend: 100_000,
    quota: 10,
    expiresAt: '2020-01-01T00:00:00.000Z',
  },
  {
    code: 'HABIS50',
    type: 'FIXED',
    value: 50_000,
    minSpend: 100_000,
    quota: 0,
    expiresAt: '2099-12-31T23:59:59.000Z',
  },
  {
    code: 'MIN1JT',
    type: 'FIXED',
    value: 100_000,
    minSpend: 1_000_000,
    quota: 5,
    expiresAt: '2099-12-31T23:59:59.000Z',
  },
];
