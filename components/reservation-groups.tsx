import Link from 'next/link'
import type { BookingBundle } from '@/lib/booking-bundles'

interface Reservation {
  id: string
  startsAt: string
  endsAt: string
  training: string
  status: string
  customer?: string
  email?: string
}
const date = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'medium' })
const time = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' })

export function ReservationGroups({ reservations, bundles, bundlesOnly = false, allowBooking = false }: { reservations: Reservation[]; bundles: BookingBundle[]; bundlesOnly?: boolean; allowBooking?: boolean }) {
  const bundledIds = new Set(bundles.flatMap((bundle) => bundle.bookingIds))
  const groups = bundles.map((bundle) => ({ id: bundle.id, bundle: true, total: bundle.totalSessions, used: bundle.usedSessions, sessions: reservations.filter((item) => bundle.bookingIds.includes(item.id)) }))
  if (!bundlesOnly) groups.push(...reservations.filter((item) => !bundledIds.has(item.id)).map((item) => ({ id: item.id, bundle: false, total: 1, used: 1, sessions: [item] })))
  return <div className="space-y-5">{groups.filter((group) => group.bundle || group.sessions.length).map((group) => {
    const sessions = [...group.sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    return <article key={group.id} className="rounded-xl border border-border bg-background p-4 sm:p-6">
      <h3 className="text-lg font-bold">{group.bundle ? `Bono de ${group.total} sesiones` : 'Sesión individual'}</h3>
      <p className="mt-1 break-all font-mono text-xs text-muted-foreground">Referencia: {group.id}</p>
      {sessions[0]?.customer && <p className="mt-3 font-semibold">{sessions[0].customer} <span className="break-all text-sm font-normal text-muted-foreground">{sessions[0].email}</span></p>}
      {group.bundle && <p className="mt-3 text-sm text-accent">{group.used} de {group.total} sesiones reservadas · Te quedan {Math.max(0, group.total - group.used)} por reservar</p>}
      {group.bundle && allowBooking && group.used < group.total && <Link href={`/reservar/bono-${group.total}?bono=${encodeURIComponent(group.id)}`} className="mt-4 inline-flex min-h-11 items-center rounded bg-red-400 px-4 font-semibold text-black">Reservar otra sesión del bono</Link>}
      <ol className="mt-4 divide-y divide-border">{sessions.map((item, index) => <li key={item.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
        <div><p className="font-semibold">{group.bundle && `${index + 1}. `}{item.training}</p><p className="mt-1 text-muted-foreground">{date.format(new Date(item.startsAt))} · {time.format(new Date(item.startsAt))}–{time.format(new Date(item.endsAt))}</p></div>
        <span className="text-xs font-semibold">{item.status === 'confirmed' ? 'Confirmada' : item.status === 'cancelled' ? 'Cancelada' : item.status}</span>
      </li>)}</ol>
    </article>
  })}{bundlesOnly && !groups.some((group) => group.sessions.length) && <p className="text-sm text-muted-foreground">Todavía no hay bonos reservados.</p>}</div>
}
