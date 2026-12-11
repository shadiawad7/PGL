import { pool } from '@/lib/db'

export interface BookingBundle {
  id: string
  userId: string
  bookingIds: string[]
}

// Keep existing reservations usable until the additive migration is applied.
export async function readBookingBundles(userId?: string): Promise<BookingBundle[]> {
  const { rows: tables } = await pool.query("SELECT to_regclass('public.booking_bundle') AS name")
  if (!tables[0]?.name) return []
  const { rows } = await pool.query<BookingBundle>(`
    SELECT p.id, p."userId", COALESCE(array_agg(m."bookingId") FILTER (WHERE m."bookingId" IS NOT NULL), '{}') AS "bookingIds"
    FROM booking_bundle p LEFT JOIN booking_bundle_member m ON m."bundleId" = p.id
    ${userId ? 'WHERE p."userId" = $1' : ''}
    GROUP BY p.id ORDER BY p."createdAt" DESC`, userId ? [userId] : [])
  return rows
}
