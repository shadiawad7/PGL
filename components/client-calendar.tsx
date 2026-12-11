'use client'

import { useMemo, useState } from 'react'

interface Reservation { id: string; startsAt: string; endsAt: string; training: string; status: string; bundleId?: string }

const madridDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
const madridTime = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' })
const weekdayNames = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function monthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = (first.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return { start, days }
}

export function ClientCalendar({ reservations }: { reservations: Reservation[] }) {
  const [month, setMonth] = useState(() => new Date())
  const { start, days } = monthDays(month)
  const reservedDates = useMemo(() => { const days = new Map<string, Reservation[]>(); for (const item of reservations) { const key = madridDate.format(new Date(item.startsAt)); days.set(key, [...(days.get(key) || []), item]) } return days }, [reservations])
  const today = madridDate.format(new Date())
  const title = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(month)

  return <section className="rounded-2xl border border-border bg-background/85 p-3 backdrop-blur-md sm:p-8">
    <div className="flex flex-col justify-between gap-5 border-b border-border pb-6 sm:flex-row sm:items-center"><div><p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">Tu calendario</p><h2 className="mt-2 text-3xl font-bold capitalize tracking-[-0.05em]">{title}</h2></div><div className="flex items-center gap-2"><button type="button" aria-label="Mes anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="border border-border px-4 py-2 text-lg">←</button><button type="button" aria-label="Mes siguiente" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="border border-border px-4 py-2 text-lg">→</button></div></div>
    <div className="mt-6 grid grid-cols-7 border-l border-t border-border">{weekdayNames.map((day) => <div key={day} className="border-b border-r border-border bg-secondary px-2 py-3 text-center font-mono text-xs font-bold">{day}</div>)}{Array.from({ length: start }).map((_, index) => <div key={`empty-${index}`} className="min-h-20 sm:min-h-28 border-b border-r border-border bg-secondary/50" />)}{Array.from({ length: days }).map((_, index) => { const day = index + 1; const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`; const reservation = reservedDates.get(key); return <div key={key} className={`min-h-20 sm:min-h-28 border-b border-r border-border min-w-0 p-1 sm:p-2 ${key === today ? 'bg-accent/10' : 'bg-background'}`}><span className={`inline-flex size-7 items-center justify-center font-mono text-xs font-bold ${reservation ? 'bg-accent text-accent-foreground' : ''}`}>{day}</span>{reservation?.map((item) => <div key={item.id} className="mt-2 text-[10px] sm:text-xs font-semibold leading-5"><p>{madridTime.format(new Date(item.startsAt))}</p><p className="truncate text-muted-foreground">{item.training}</p>{item.bundleId && <p className="text-accent">Bono · 5 sesiones</p>}</div>)}</div> })}</div>
    <div className="mt-5 flex flex-wrap gap-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="size-3 bg-accent" /> Reserva confirmada</span><span className="flex items-center gap-2"><span className="size-3 border border-border" /> Libre</span></div>
  </section>
}
