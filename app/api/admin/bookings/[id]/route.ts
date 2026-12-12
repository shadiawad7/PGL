import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { user } from '@/lib/db/schema'
async function guard() { const session = await auth.api.getSession({ headers: await headers() }); if (!session?.user) return false; const row = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1); return row[0]?.role === 'admin' }

async function change(request: Request, params: Promise<{ id: string }>, remove: boolean) {
  if (!await guard()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (!remove) {
    const body = await request.json().catch(() => null)
    // Reactivation must go through availability and allowance validation.
    if (body?.status !== 'cancelled') return NextResponse.json({ error: 'Solo se permite cancelar. Para reservar de nuevo, utiliza el calendario.' }, { status: 400 })
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT id FROM training_type ORDER BY id FOR UPDATE')
    const { rows } = await client.query(remove ? 'DELETE FROM booking WHERE id = $1 RETURNING id' : 'UPDATE booking SET status = $2, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id', remove ? [(await params).id] : [(await params).id, 'cancelled'])
    await client.query('COMMIT')
    return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Sesión no encontrada.' }, { status: 404 })
  } catch {
    await client.query('ROLLBACK')
    return NextResponse.json({ error: 'No se pudo actualizar la sesión.' }, { status: 500 })
  } finally { client.release() }
}
export const DELETE = (request: Request, { params }: { params: Promise<{ id: string }> }) => change(request, params, true)
export const PATCH = (request: Request, { params }: { params: Promise<{ id: string }> }) => change(request, params, false)
