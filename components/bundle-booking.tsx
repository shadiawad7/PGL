'use client'

import { isTrainingBundle } from '@/lib/training-format'
import { useState } from 'react'
import { AvailabilityCalendar } from '@/components/availability-calendar'

export function BundleBooking({ trainings, totalSessions = 5, remainingSessions = totalSessions, bundleId }: { totalSessions?: number; remainingSessions?: number; bundleId?: string; trainings: { id: string; name: string; durationMinutes: number }[] }) {
  const eligibleTrainings = trainings.filter((item) => !isTrainingBundle(item))
  const [training, setTraining] = useState(eligibleTrainings[0]?.id || '')
  const [started, setStarted] = useState(false)
  if (!eligibleTrainings.length) return <p className="mt-8">No hay entrenamientos disponibles en este momento.</p>
  return <div className="mt-8">
    <label className="grid max-w-lg gap-3 font-semibold">Entrenamiento del bono de {totalSessions} sesiones
      <select value={training} disabled={started} onChange={(event) => setTraining(event.target.value)} className="min-h-12 w-full rounded-lg border border-border bg-background p-3 text-foreground">
        {eligibleTrainings.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.durationMinutes} min por sesión</option>)}
      </select>
    </label>
    {!started ? <button onClick={() => setStarted(true)} className="mt-5 rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground">Elegir fechas</button> : <AvailabilityCalendar key={training} training={training} bundle totalSessions={totalSessions} remainingSessions={remainingSessions} bundleId={bundleId} />}
  </div>
}
