import { pool } from '@/lib/db'

export interface BookingBundle {
  id: string
  userId: string
  totalSessions: number
  trainingTypeId: string | null
  usedSessions: number
  bookingIds: string[]
}

// Keep existing reservations usable until the additive migration is applied.
export async function readBookingBundles(userId?: string): Promise<BookingBundle[]> {
  const { rows: tables } = await pool.query("SELECT to_regclass('public.booking_bundle') AS name")
  if (!tables[0]?.name) return []
  const { rows } = await pool.query<BookingBundle>(`
    SELECT p.id, p."userId", COALESCE((to_jsonb(p)->>'totalSessions')::int, 5) AS "totalSessions", to_jsonb(p)->>'trainingTypeId' AS "trainingTypeId",
    (SELECT count(*)::int FROM booking_bundle_member bm JOIN booking b ON b.id = bm."bookingId" WHERE bm."bundleId" = p.id AND b.status <> 'cancelled') AS "usedSessions", COALESCE(array_agg(m."bookingId") FILTER (WHERE m."bookingId" IS NOT NULL), '{}') AS "bookingIds"
    FROM booking_bundle p LEFT JOIN booking_bundle_member m ON m."bundleId" = p.id
    ${userId ? 'WHERE p."userId" = $1' : ''}
    GROUP BY p.id ORDER BY p."createdAt" DESC`, userId ? [userId] : [])
  return rows
}
