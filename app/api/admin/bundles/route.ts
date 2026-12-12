import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { isTrainingBundle } from '@/lib/training-format'

async function admin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return false
  const { rows } = await pool.query('SELECT role FROM "user" WHERE id = $1', [session.user.id])
  return rows[0]?.role === 'admin'
}

async function mutate(request: Request, action: 'create' | 'edit' | 'delete') {
  if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body || (action !== 'create' && (typeof body.id !== 'string' || !body.id)) || (action !== 'delete' && (![5, 10].includes(body.totalSessions) || typeof body.userId !== 'string' || !body.userId || typeof body.trainingTypeId !== 'string' || !body.trainingTypeId))) return NextResponse.json({ error: 'Revisa el cliente, el entrenamiento y el tamaño del bono.' }, { status: 400 })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const reject = async (error: string, status = 409) => { await client.query('ROLLBACK'); return NextResponse.json({ error }, { status }) }
    // Same lock order as customer bookings, so allowance edits cannot race them.
    const { rows: types } = await client.query('SELECT * FROM training_type ORDER BY id FOR UPDATE')
    const id = action === 'create' ? crypto.randomUUID() : body.id
    if (action !== 'create') {
      const { rows } = await client.query('SELECT * FROM booking_bundle WHERE id = $1 FOR UPDATE', [id])
      if (!rows[0]) return await reject('Bono no encontrado.', 404)
      if (action === 'delete') {
        // Memberships cascade; sessions remain as individual bookings.
        await client.query('DELETE FROM booking_bundle WHERE id = $1', [id])
        await client.query('COMMIT')
        return NextResponse.json({ ok: true })
      }
      const { rows: usage } = await client.query(`SELECT count(*)::int AS linked, count(*) FILTER (WHERE b.status <> 'cancelled')::int AS used FROM booking_bundle_member m JOIN booking b ON b.id = m."bookingId" WHERE m."bundleId" = $1`, [id])
      if (usage[0].used > body.totalSessions) return await reject('El bono no puede tener menos sesiones que las ya utilizadas o reservadas.')
      if (usage[0].linked > 0 && (rows[0].userId !== body.userId || rows[0].trainingTypeId !== body.trainingTypeId)) return await reject('Un bono con sesiones vinculadas no puede cambiar de cliente ni de entrenamiento.')
    }
    const { rows: users } = await client.query('SELECT id FROM "user" WHERE id = $1 AND role = $2 FOR SHARE', [body.userId, 'client'])
    if (!users.length) return await reject('Selecciona un cliente válido.', 400)
    const training = types.find((item) => item.id === body.trainingTypeId)
    if (!training || isTrainingBundle(training) || (action === 'create' && !training.active)) return await reject('Selecciona un entrenamiento válido.', 400)
    if (action === 'create') await client.query('INSERT INTO booking_bundle (id, "userId", "trainingTypeId", "totalSessions") VALUES ($1, $2, $3, $4)', [id, body.userId, body.trainingTypeId, body.totalSessions])
    else await client.query('UPDATE booking_bundle SET "userId" = $1, "trainingTypeId" = $2, "totalSessions" = $3 WHERE id = $4', [body.userId, body.trainingTypeId, body.totalSessions, id])
    await client.query('COMMIT')
    return NextResponse.json({ ok: true, id })
  } catch {
    await client.query('ROLLBACK')
    return NextResponse.json({ error: 'No se ha podido guardar el cambio. Inténtalo de nuevo.' }, { status: 500 })
  } finally { client.release() }
}
export const POST = (request: Request) => mutate(request, 'create')
export const PATCH = (request: Request) => mutate(request, 'edit')
export const DELETE = (request: Request) => mutate(request, 'delete')
