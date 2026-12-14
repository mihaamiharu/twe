import type { UserRole, VoucherType } from './types';

export const DEFAULT_SANDBOX_ID = 'default';
export const INITIAL_MEMBER_WALLET = 1_000_000;
export const APPROVAL_THRESHOLD = 500_000;
export const SEED_PASSWORD = 'Password123!';
export const DEFAULT_CANCELLATION_POLICY =
  'Gratis batal sebelum jadwal dimulai; saldo & kuota voucher kembali otomatis.';

export interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  walletBalance: number;
}

export interface SeedSpace {
  id: string;
  displayOrder: number;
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
    displayOrder: 1,
    name: 'Ruang Merdeka',
    city: 'Jakarta',
    address: 'Jl. Medan Merdeka Selatan No. 12, Jakarta Pusat',
    capacity: 6,
    hourlyRate: 150_000,
    facilities: ['Wi-Fi', 'TV 55"', 'Whiteboard'],
    description: 'Ruang meeting pas buat sprint review, standup, atau diskusi tim kecil.',
    category: 'Meeting Room',
    floor: 'Lantai 12',
    rating: 4.8,
    reviewCount: 32,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-jkt-merdeka.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jkt-sudirman',
    displayOrder: 2,
    name: 'Auditorium Sudirman',
    city: 'Jakarta',
    address: 'Jl. Jend. Sudirman Kav. 52, Jakarta Selatan',
    capacity: 20,
    hourlyRate: 350_000,
    facilities: ['Wi-Fi', 'Projector', 'Sound System', 'Video Conference'],
    description: 'Aula luas buat workshop, townhall, atau sesi demo bareng seluruh tim.',
    category: 'Auditorium',
    floor: 'Lantai 3 · Main Hall',
    rating: 4.9,
    reviewCount: 48,
    operatingHours: '08:00–22:00 WIB',
    imageUrl: '/images/spaces/space-jkt-sudirman.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-bdg-dago',
    displayOrder: 3,
    name: 'Studio Dago',
    city: 'Bandung',
    address: 'Jl. Ir. H. Juanda No. 88, Bandung',
    capacity: 8,
    hourlyRate: 120_000,
    facilities: ['Wi-Fi', 'Whiteboard', 'Coffee Corner'],
    description: 'Studio santai bercahaya alami, enak buat brainstorming dan kerja bareng.',
    category: 'Creative Studio',
    floor: 'Lantai 2',
    rating: 4.8,
    reviewCount: 26,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-bdg-dago.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-bdg-braga',
    displayOrder: 4,
    name: 'Boardroom Braga',
    city: 'Bandung',
    address: 'Jl. Braga No. 45, Bandung',
    capacity: 12,
    hourlyRate: 250_000,
    facilities: ['Wi-Fi', 'Smart TV', 'Video Conference'],
    description: 'Ruang meeting rapi buat presentasi klien dan planning kuartalan.',
    category: 'Boardroom',
    floor: 'Lantai 5',
    rating: 4.9,
    reviewCount: 31,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-bdg-braga.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jog-malioboro',
    displayOrder: 5,
    name: 'Pod Malioboro',
    city: 'Yogyakarta',
    address: 'Jl. Malioboro No. 21, Yogyakarta',
    capacity: 4,
    hourlyRate: 80_000,
    facilities: ['Wi-Fi', 'Monitor 27"'],
    description: 'Pod tenang buat 4 orang, cocok untuk fokus kerja, pair programming, atau interview.',
    category: 'Focus Pod',
    floor: 'Lantai 2',
    rating: 4.7,
    reviewCount: 24,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-jog-malioboro.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-sby-tunjungan',
    displayOrder: 6,
    name: 'Boardroom Tunjungan',
    city: 'Surabaya',
    address: 'Jl. Tunjungan No. 102, Genteng, Surabaya',
    capacity: 14,
    hourlyRate: 280_000,
    facilities: ['Wi-Fi', 'Video Conference', 'Smart TV', 'Projector', 'Coffee Corner'],
    description:
      'Boardroom eksekutif di lantai 15 dengan panorama kota Surabaya, meja walnut untuk 14 orang, dan perangkat video conference.',
    category: 'Boardroom',
    floor: 'Lantai 15',
    rating: 4.9,
    reviewCount: 33,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-sby-tunjungan.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jkt-kemang',
    displayOrder: 7,
    name: 'Creative Loft Kemang',
    city: 'Jakarta',
    address: 'Jl. Kemang Raya No. 64, Jakarta Selatan',
    capacity: 8,
    hourlyRate: 180_000,
    facilities: ['Wi-Fi', 'Whiteboard', 'Coffee Corner', 'Smart TV'],
    description:
      'Loft kreatif bergaya industrial-tropis dengan sudut lounge santai, area kolaborasi, dan bar kopi untuk sesi ideation.',
    category: 'Creative Studio',
    floor: 'Lt. 3 · South Wing',
    rating: 4.9,
    reviewCount: 35,
    operatingHours: '08:00–22:00 WIB',
    imageUrl: '/images/spaces/space-jkt-kemang.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jkt-scbd',
    displayOrder: 8,
    name: 'Focus Pod SCBD',
    city: 'Jakarta',
    address: 'Jl. Jend. Sudirman Kav. 52–53, Kawasan SCBD, Jakarta Selatan',
    capacity: 4,
    hourlyRate: 110_000,
    facilities: ['Wi-Fi', 'Soundproof', 'Monitor 27"', 'Video Conference'],
    description:
      'Pod kedap suara di lantai 18 kawasan SCBD dengan pemandangan gedung pencakar langit, ideal untuk call penting dan deep work.',
    category: 'Focus Pod',
    floor: 'Lantai 18',
    rating: 4.7,
    reviewCount: 29,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-jkt-scbd.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-bdg-riau',
    displayOrder: 9,
    name: 'Ruang Riau',
    city: 'Bandung',
    address: 'Jl. L.L.R.E. Martadinata (Riau) No. 57, Bandung',
    capacity: 6,
    hourlyRate: 135_000,
    facilities: ['Wi-Fi', 'Whiteboard', 'Smart TV', 'Coffee Corner'],
    description:
      'Ruang rapat butik minimalis bernuansa kayu hangat dengan dinding tulis kaca, pas untuk sprint planning dan diskusi produk.',
    category: 'Meeting Room',
    floor: 'Lantai 2',
    rating: 4.8,
    reviewCount: 23,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-bdg-riau.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jog-palagan',
    displayOrder: 10,
    name: 'Paviliun Palagan',
    city: 'Yogyakarta',
    address: 'Jl. Palagan Tentara Pelajar KM 8, Sleman, Yogyakarta',
    capacity: 10,
    hourlyRate: 160_000,
    facilities: ['Wi-Fi', 'Smart TV', 'Video Conference', 'Whiteboard'],
    description:
      'Paviliun rapat bernuansa Jawa modern dengan pintu kaca menghadap taman hijau, nyaman untuk workshop dan diskusi tim.',
    category: 'Meeting Room',
    floor: 'Lt. 1 · Courtyard',
    rating: 4.9,
    reviewCount: 27,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-jog-palagan.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-jog-prawirotaman',
    displayOrder: 11,
    name: 'Studio Prawirotaman',
    city: 'Yogyakarta',
    address: 'Jl. Prawirotaman No. 38, Mergangsan, Yogyakarta',
    capacity: 8,
    hourlyRate: 130_000,
    facilities: ['Wi-Fi', 'Whiteboard', 'Coffee Corner', 'Projector'],
    description:
      'Studio workshop dengan pencahayaan skylight alami, area teras asri, papan tulis, dan sudut kopi artisan untuk sesi desain.',
    category: 'Creative Studio',
    floor: 'Lt. 2 · Terrace',
    rating: 4.8,
    reviewCount: 19,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-jog-prawirotaman.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
  },
  {
    id: 'space-sby-pakuwon',
    displayOrder: 12,
    name: 'Ruang Pakuwon',
    city: 'Surabaya',
    address: 'Jl. Puncak Indah Lontar No. 2, Surabaya Barat',
    capacity: 6,
    hourlyRate: 145_000,
    facilities: ['Wi-Fi', 'Smart TV', 'Soundproof', 'Video Conference'],
    description:
      'Ruang meeting modern di Surabaya Barat dengan partisi kaca akustik, layar presentasi, dan suasana tenang untuk rapat fokus.',
    category: 'Meeting Room',
    floor: 'Lantai 9',
    rating: 4.7,
    reviewCount: 21,
    operatingHours: '08:00–21:00 WIB',
    imageUrl: '/images/spaces/space-sby-pakuwon.webp',
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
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
