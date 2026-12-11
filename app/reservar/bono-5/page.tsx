import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { trainingType } from '@/lib/db/schema'
import { BrandLogo } from '@/components/brand-logo'
import { BundleBooking } from '@/components/bundle-booking'

export default async function BundlePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  const trainings = await db.select({ id: trainingType.id, name: trainingType.name, durationMinutes: trainingType.durationMinutes }).from(trainingType).where(eq(trainingType.active, true)).orderBy(asc(trainingType.name))
  return <main className="reservation-page reservation-calendar min-h-screen">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-5 py-5 sm:px-10"><BrandLogo priority /><Link href="/mi-cuenta" className="font-semibold">Mi cuenta</Link></header>
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <Link href="/reservar" className="text-sm font-semibold text-red-400">← Volver a formatos</Link>
      <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-6xl">Bono de 5 sesiones</h1>
      <p className="mt-5 max-w-2xl text-lg text-white/75">Elige un entrenamiento y las cinco fechas y horas. Confirmarás un único bono con todas sus sesiones, que podrás consultar en tu cuenta.</p>
      <BundleBooking trainings={trainings} />
    </div>
  </main>
}
