import Link from 'next/link'
import { headers } from 'next/headers'
import { readBookingBundles } from '@/lib/booking-bundles'
import { redirect, notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { trainingType } from '@/lib/db/schema'
import { BrandLogo } from '@/components/brand-logo'
import { BundleBooking } from '@/components/bundle-booking'

export async function BundlePageContent({ totalSessions, bundleId }: { totalSessions: number; bundleId?: string }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  const existing = bundleId ? (await readBookingBundles(session.user.id)).find((item) => item.id === bundleId) : undefined
  if (bundleId && (!existing || existing.totalSessions !== totalSessions)) notFound()
  const remaining = existing ? existing.totalSessions - existing.usedSessions : totalSessions
  const trainings = await db.select({ id: trainingType.id, name: trainingType.name, durationMinutes: trainingType.durationMinutes }).from(trainingType).where(eq(trainingType.active, true)).orderBy(asc(trainingType.name))
  return <main className="reservation-page reservation-calendar min-h-screen">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-5 py-5 sm:px-10"><BrandLogo priority /><Link href="/mi-cuenta" className="font-semibold">Mi cuenta</Link></header>
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <Link href="/reservar" className="text-sm font-semibold text-red-400">← Volver a formatos</Link>
      <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-6xl">Bono de {totalSessions} sesiones</h1>
      <p className="mt-5 max-w-2xl text-lg text-white/75">Confirma desde una sesión y reserva las demás cuando sepas tus fechas. Todas quedarán vinculadas al mismo bono.</p>
      <p className="mt-4 font-semibold text-red-400">Te quedan {remaining} de {totalSessions} sesiones por reservar.</p>
      {remaining > 0 ? <BundleBooking trainings={existing?.trainingTypeId ? trainings.filter((item) => item.id === existing.trainingTypeId) : trainings} totalSessions={totalSessions} remainingSessions={remaining} bundleId={bundleId} /> : <Link href="/mi-cuenta" className="mt-6 block underline">Bono completo · Ver mis reservas</Link>}
    </div>
  </main>
}

