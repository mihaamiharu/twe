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

interface SpaceRow {
  id: string;
  name: string;
  city: string;
  address: string;
  capacity: number;
  hourly_rate: number;
  facilities: string;
  description: string;
}

interface SlotRow {
  space_id: string;
  start_time: string;
  end_time: string;
  status: 'PENDING_APPROVAL' | 'CONFIRMED';
}

function mapSpaceRow(row: SpaceRow, bookedSlots?: BookedSlot[]): SpaceItem {
  let facilities: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.facilities);
    if (Array.isArray(parsed)) {
      facilities = parsed.filter((v): v is string => typeof v === 'string');
    }
  } catch {
    facilities = [];
  }

  return {
    id: row.id,
    name: row.name,
    city: row.city,
    address: row.address,
    capacity: row.capacity,
    hourlyRate: row.hourly_rate,
    facilities,
    description: row.description,
    ...(bookedSlots !== undefined ? { bookedSlots } : {}),
  };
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
    const minCapacityRaw = c.req.query('minCapacity')?.trim() ?? '';
    const date = c.req.query('date')?.trim() ?? '';
    const q = c.req.query('q')?.trim() ?? '';

    const errors: FieldErrors = {};
    let minCapacity: number | null = null;

    if (minCapacityRaw.length > 0) {
      minCapacity = parsePositiveIntString(minCapacityRaw);
      if (minCapacity === null) {
        errors.minCapacity = ['Kapasitas minimal harus berupa bilangan bulat >= 1.'];
      }
    }

    if (date.length > 0 && !isValidDateString(date)) {
      errors.date = ['Format tanggal tidak valid. Gunakan format YYYY-MM-DD.'];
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
    if (minCapacity !== null) {
      conditions.push('capacity >= ?');
      params.push(minCapacity);
    }
    if (q.length > 0) {
      conditions.push(
        '(LOWER(name) LIKE LOWER(?) OR LOWER(city) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))',
      );
      const pattern = `%${q}%`;
      params.push(pattern, pattern, pattern);
    }

    const rows = db
      .query<SpaceRow, Array<string | number>>(
        `SELECT id, name, city, address, capacity, hourly_rate, facilities, description
         FROM spaces
         WHERE ${conditions.join(' AND ')}
         ORDER BY city ASC, hourly_rate ASC, id ASC`,
      )
      .all(...params);

    let slotsBySpace: Map<string, BookedSlot[]> | undefined;
    if (date.length > 0) {
      slotsBySpace = new Map<string, BookedSlot[]>();
      const slotRows = db
        .query<SlotRow, [string, string]>(
          `SELECT space_id, start_time, end_time, status
           FROM bookings
           WHERE sandbox_id = ? AND date = ? AND status IN ('PENDING_APPROVAL', 'CONFIRMED')
           ORDER BY start_time ASC`,
        )
        .all(sandboxId, date);

      for (const slot of slotRows) {
        const list = slotsBySpace.get(slot.space_id) ?? [];
        list.push({
          startTime: slot.start_time,
          endTime: slot.end_time,
          status: slot.status,
        });
        slotsBySpace.set(slot.space_id, list);
      }
    }

    const items = rows.map((row) =>
      mapSpaceRow(row, slotsBySpace ? (slotsBySpace.get(row.id) ?? []) : undefined),
    );

    return c.json({ items }, 200);
  });

  routes.get('/spaces/:id', (c) => {
    const sandboxId = c.get('sandboxId');
    const id = c.req.param('id');

    const row = db
      .query<SpaceRow, [string, string]>(
        `SELECT id, name, city, address, capacity, hourly_rate, facilities, description
         FROM spaces
         WHERE sandbox_id = ? AND id = ?`,
      )
      .get(sandboxId, id);

    if (!row) {
      return jsonError(c, 404, 'Ruang tidak ditemukan.');
    }

    return c.json(mapSpaceRow(row), 200);
  });

  return routes;
}
