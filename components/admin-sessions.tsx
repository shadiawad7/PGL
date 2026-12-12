'use client'

import { useState } from 'react'
import type { BookingBundle } from '@/lib/booking-bundles'
interface Session { id: string; startsAt: string; endsAt: string; training: string; customer: string; email: string; status: string }
const date = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'medium', timeStyle: 'short' })
export function AdminSessions({ bookings, bundles, refresh }: { bookings: Session[]; bundles: BookingBundle[]; refresh: () => Promise<void> }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [kind, setKind] = useState('all')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const membership = new Map(bundles.flatMap((bundle) => bundle.bookingIds.map((id) => [id, bundle] as const)))
  const rows = bookings.filter((item) => `${item.customer} ${item.email} ${item.training}`.toLowerCase().includes(search.toLowerCase()) && (status === 'all' || item.status === status) && (kind === 'all' || (kind === 'bundle' ? membership.has(item.id) : !membership.has(item.id))))
  async function change(id: string, remove: boolean) {
    if (busy || !window.confirm(remove ? '¿Eliminar definitivamente esta sesión? Si pertenece a un bono, volverá a quedar una sesión pendiente.' : '¿Cancelar esta sesión y liberar el horario? Si pertenece a un bono, volverá a quedar una sesión pendiente.')) return
    setBusy(true); setMessage('')
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: remove ? 'DELETE' : 'PATCH', headers: { 'Content-Type': 'application/json' }, ...(remove ? {} : { body: JSON.stringify({ status: 'cancelled' }) }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar la sesión.')
      setMessage(remove ? 'Sesión eliminada.' : 'Sesión cancelada. Horario liberado.')
      await refresh()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Error de conexión.') }
    finally { setBusy(false) }
  }
  return <section className="space-y-5"><h2 className="text-2xl font-bold">Todas las sesiones</h2>
    <div className="grid gap-3 sm:grid-cols-3"><label className="grid gap-2 text-sm">Cliente o entrenamiento<input value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-11 rounded border bg-background p-3" /></label><label className="grid gap-2 text-sm">Estado<select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded border bg-background p-3"><option value="all">Todos</option><option value="confirmed">Confirmadas</option><option value="cancelled">Canceladas</option></select></label><label className="grid gap-2 text-sm">Tipo de reserva<select value={kind} onChange={(event) => setKind(event.target.value)} className="min-h-11 rounded border bg-background p-3"><option value="all">Todas</option><option value="bundle">De bonos</option><option value="single">Sueltas</option></select></label></div>
    {message && <p role="status" className="border p-4 text-sm">{message}</p>}
    <p className="text-sm text-muted-foreground">{rows.length} sesiones</p>
    <div className="space-y-3">{rows.map((item) => { const bundle = membership.get(item.id); return <article key={item.id} className="flex flex-wrap justify-between gap-5 rounded-xl border bg-background p-5"><div><h3 className="font-bold">{item.customer} · {item.training}</h3><p className="mt-1 break-all text-sm text-muted-foreground">{item.email}</p><p className="mt-2 text-sm">{date.format(new Date(item.startsAt))}</p><p className="mt-2 text-sm">{item.status === 'confirmed' ? 'Confirmada' : item.status === 'cancelled' ? 'Cancelada' : item.status} · {bundle ? `Bono de ${bundle.totalSessions} sesiones` : 'Sesión suelta'}</p>{bundle && <p className="mt-1 break-all text-xs text-muted-foreground">Bono: {bundle.id}</p>}</div><div className="flex flex-wrap items-center gap-4">{item.status === 'confirmed' && <button disabled={busy} onClick={() => void change(item.id, false)} className="min-h-11 underline">Cancelar sesión</button>}<button disabled={busy} onClick={() => void change(item.id, true)} className="min-h-11 text-red-400 underline">Eliminar</button></div></article> })}</div>
    {!rows.length && <p className="text-sm text-muted-foreground">No hay sesiones con estos filtros.</p>}
  </section>
}
