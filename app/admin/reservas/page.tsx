import { readBookingBundles } from '@/lib/booking-bundles'
import { ReservationGroups } from '@/components/reservation-groups'
import { BrandLogo } from '@/components/brand-logo'
import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { desc, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { booking, timeSlot, trainingType, user } from '@/lib/db/schema'

export default async function AdminReservationsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  const currentUser = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1)
  if (currentUser[0]?.role !== 'admin') redirect('/mi-cuenta')
  const rows = await db.select({ booking, customer: user, slot: timeSlot, training: trainingType }).from(booking).innerJoin(user, eq(booking.userId, user.id)).innerJoin(timeSlot, eq(booking.timeSlotId, timeSlot.id)).innerJoin(trainingType, eq(timeSlot.trainingTypeId, trainingType.id)).orderBy(desc(timeSlot.startsAt))
  const bundles = await readBookingBundles()
  const reservations = rows.map(({ booking: item, customer, slot, training }) => ({ id: item.id, startsAt: slot.startsAt.toISOString(), endsAt: slot.endsAt.toISOString(), training: training.name, status: item.status, customer: customer.name, email: customer.email }))
  const reservationCount = rows.length - bundles.reduce((sum, bundle) => sum + Math.max(0, bundle.bookingIds.length - 1), 0)
  return <main className="min-h-screen bg-secondary"><header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-primary px-6 py-6 text-primary-foreground lg:px-10"><BrandLogo priority /><Link href="/mi-cuenta" className="text-sm">Mi cuenta</Link></header><div className="mx-auto max-w-7xl px-6 py-14 lg:px-10"><Link href="/admin" className="font-mono text-xs uppercase tracking-[0.16em] text-accent">← Panel</Link><div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Administración</p><h1 className="mt-4 text-5xl font-bold tracking-[-0.06em]">Todas las reservas.</h1></div><p className="text-sm text-muted-foreground">{reservationCount} reservas registradas</p></div><section className="mt-12"><ReservationGroups reservations={reservations} bundles={bundles} />{rows.length === 0 && <p className="p-8 text-sm text-muted-foreground">Aún no hay reservas de clientes.</p>}</section></div></main>
}
