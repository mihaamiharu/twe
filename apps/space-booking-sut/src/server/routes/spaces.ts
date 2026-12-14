import type { Database } from 'bun:sqlite';
import { Hono, type Context } from 'hono';
import { wantsHtml } from '../middleware';
import type { AppEnv, BookedSlot, SpaceItem } from '../types';
import {
  isValidDateString,
  jsonError,
  parsePositiveIntString,
  type FieldErrors,
} from '../validation';

const SORT_ORDER_BY = {
  featured: 'display_order ASC, id ASC',
  price_asc: 'hourly_rate ASC, display_order ASC, id ASC',
  price_desc: 'hourly_rate DESC, display_order ASC, id ASC',
  capacity_desc: 'capacity DESC, display_order ASC, id ASC',
  rating_desc: 'rating DESC, review_count DESC, display_order ASC, id ASC',
} as const;

type SortKey = keyof typeof SORT_ORDER_BY;

interface SpaceRow {
  id: string;
  name: string;
  city: string;
  address: string;
  capacity: number;
  hourly_rate: number;
  facilities: string;
  description: string;
  category: string;
  floor: string;
  rating: number;
  review_count: number;
  operating_hours: string;
  image_url: string;
  cancellation_policy: string;
}

interface SlotRow {
  space_id: string;
  start_time: string;
  end_time: string;
  status: 'PENDING_APPROVAL' | 'CONFIRMED';
}

const SPACE_SELECT_COLUMNS = `
  id, name, city, address, capacity, hourly_rate, facilities, description,
  category, floor, rating, review_count, operating_hours, image_url, cancellation_policy
`;

function parseFacilitiesJson(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string');
    }
  } catch {
    // fallback to empty list
  }
  return [];
}

function mapSpaceRow(row: SpaceRow, bookedSlots?: BookedSlot[]): SpaceItem {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    address: row.address,
    capacity: row.capacity,
    hourlyRate: row.hourly_rate,
    facilities: parseFacilitiesJson(row.facilities),
    description: row.description,
    category: row.category,
    floor: row.floor,
    rating: row.rating,
    reviewCount: row.review_count,
    operatingHours: row.operating_hours,
    imageUrl: row.image_url,
    cancellationPolicy: row.cancellation_policy,
    ...(bookedSlots !== undefined ? { bookedSlots } : {}),
  };
}

function queryBookedSlots(
  db: Database,
  sandboxId: string,
  date: string,
  spaceId?: string,
): Map<string, BookedSlot[]> {
  const slotsBySpace = new Map<string, BookedSlot[]>();
  const sql = spaceId
    ? `SELECT space_id, start_time, end_time, status
       FROM bookings
       WHERE sandbox_id = ? AND date = ? AND space_id = ? AND status IN ('PENDING_APPROVAL', 'CONFIRMED')
       ORDER BY start_time ASC`
    : `SELECT space_id, start_time, end_time, status
       FROM bookings
       WHERE sandbox_id = ? AND date = ? AND status IN ('PENDING_APPROVAL', 'CONFIRMED')
       ORDER BY start_time ASC`;

  const slotRows = spaceId
    ? db.query<SlotRow, [string, string, string]>(sql).all(sandboxId, date, spaceId)
    : db.query<SlotRow, [string, string]>(sql).all(sandboxId, date);

  for (const slot of slotRows) {
    const list = slotsBySpace.get(slot.space_id) ?? [];
    list.push({
      startTime: slot.start_time,
      endTime: slot.end_time,
      status: slot.status,
    });
    slotsBySpace.set(slot.space_id, list);
  }
  return slotsBySpace;
}

export function createSpacesRoutes(
  db: Database,
  serveSpa?: (c: Context<AppEnv>) => Response,
): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();

  routes.get('/spaces', (c) => {
    if (serveSpa && wantsHtml(c.req.raw)) {
      return serveSpa(c);
    }

    const sandboxId = c.get('sandboxId');
    const city = c.req.query('city')?.trim() ?? '';
    const category = c.req.query('category')?.trim() ?? '';
    const minCapacityRaw = c.req.query('minCapacity')?.trim() ?? '';
    const date = c.req.query('date')?.trim() ?? '';
    const q = c.req.query('q')?.trim() ?? '';
    const sortRaw = c.req.query('sort')?.trim() ?? '';
    const pageRaw = c.req.query('page')?.trim() ?? '';
    const limitRaw = c.req.query('limit')?.trim() ?? '';

    const rawFacilities = c.req.queries('facility') ?? [];
    const requiredFacilities = Array.from(
      new Set(
        rawFacilities
          .flatMap((entry) => entry.split(','))
          .map((token) => token.trim().toLowerCase())
          .filter((token) => token.length > 0),
      ),
    );

    const errors: FieldErrors = {};
    let minCapacity: number | null = null;
    let sortKey: SortKey = 'featured';
    let parsedPage: number | null = null;
    let parsedLimit: number | null = null;

    if (minCapacityRaw.length > 0) {
      minCapacity = parsePositiveIntString(minCapacityRaw);
      if (minCapacity === null) {
        errors.minCapacity = ['Kapasitas minimal harus berupa bilangan bulat >= 1.'];
      }
    }

    if (date.length > 0 && !isValidDateString(date)) {
      errors.date = ['Format tanggal tidak valid. Gunakan format YYYY-MM-DD.'];
    }

    if (sortRaw.length > 0) {
      if (!(sortRaw in SORT_ORDER_BY)) {
        errors.sort = [
          'Urutan tidak valid. Gunakan salah satu dari: featured, price_asc, price_desc, capacity_desc, rating_desc.',
        ];
      } else {
        sortKey = sortRaw as SortKey;
      }
    }

    if (pageRaw.length > 0) {
      parsedPage = parsePositiveIntString(pageRaw);
      if (parsedPage === null) {
        errors.page = ['Halaman harus berupa bilangan bulat >= 1.'];
      }
    }

    if (limitRaw.length > 0) {
      parsedLimit = parsePositiveIntString(limitRaw);
      if (parsedLimit === null || parsedLimit > 50) {
        errors.limit = ['Limit harus berupa bilangan bulat antara 1 hingga 50.'];
      }
    }

    if (Object.keys(errors).length > 0) {
      return jsonError(c, 422, 'Parameter filter ruang tidak valid.', errors);
    }

    const conditions = ['sandbox_id = ?'];
    const params: Array<string | number> = [sandboxId];

    if (city.length > 0) {
      conditions.push('LOWER(city) = LOWER(?)');
      params.push(city);
    }
    if (category.length > 0) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }
    if (minCapacity !== null) {
      conditions.push('capacity >= ?');
      params.push(minCapacity);
    }
    if (q.length > 0) {
      conditions.push(
        '(LOWER(name) LIKE LOWER(?) OR LOWER(city) LIKE LOWER(?) OR LOWER(address) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(category) LIKE LOWER(?))',
      );
      const pattern = `%${q}%`;
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    const orderBy = SORT_ORDER_BY[sortKey];
    const rows = db
      .query<SpaceRow, Array<string | number>>(
        `SELECT ${SPACE_SELECT_COLUMNS}
         FROM spaces
         WHERE ${conditions.join(' AND ')}
         ORDER BY ${orderBy}`,
      )
      .all(...params);

    const filteredRows =
      requiredFacilities.length > 0
        ? rows.filter((row) => {
            const facSet = new Set(parseFacilitiesJson(row.facilities).map((f) => f.trim().toLowerCase()));
            return requiredFacilities.every((reqFac) => facSet.has(reqFac));
          })
        : rows;

    const total = filteredRows.length;
    const isPaginated = parsedPage !== null || parsedLimit !== null;
    const page = parsedPage ?? 1;
    const limit = isPaginated ? (parsedLimit ?? 6) : total;
    const totalPages = isPaginated ? Math.max(1, Math.ceil(total / limit)) : 1;

    const pagedRows = isPaginated
      ? filteredRows.slice((page - 1) * limit, page * limit)
      : filteredRows;

    const slotsBySpace =
      date.length > 0 ? queryBookedSlots(db, sandboxId, date) : undefined;

    const items = pagedRows.map((row) =>
      mapSpaceRow(row, slotsBySpace ? (slotsBySpace.get(row.id) ?? []) : undefined),
    );

    return c.json({ items, total, page, limit, totalPages }, 200);
  });

  routes.get('/spaces/:id', (c) => {
    if (serveSpa && wantsHtml(c.req.raw)) {
      return serveSpa(c);
    }

    const sandboxId = c.get('sandboxId');
    const id = c.req.param('id');
    const date = c.req.query('date')?.trim() ?? '';

    if (date.length > 0 && !isValidDateString(date)) {
      return jsonError(c, 422, 'Parameter filter ruang tidak valid.', {
        date: ['Format tanggal tidak valid. Gunakan format YYYY-MM-DD.'],
      });
    }

    const row = db
      .query<SpaceRow, [string, string]>(
        `SELECT ${SPACE_SELECT_COLUMNS}
         FROM spaces
         WHERE sandbox_id = ? AND id = ?`,
      )
      .get(sandboxId, id);

    if (!row) {
      return jsonError(c, 404, 'Ruang tidak ditemukan.');
    }

    const bookedSlots =
      date.length > 0 ? (queryBookedSlots(db, sandboxId, date, id).get(id) ?? []) : undefined;

    return c.json(mapSpaceRow(row, bookedSlots), 200);
  });

  return routes;
}
