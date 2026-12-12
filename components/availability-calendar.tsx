'use client'

import Link from 'next/link'
import { PrivacyNotice } from '@/components/privacy-notice'
import { useEffect, useMemo, useRef, useState } from 'react'

interface Slot {
  id: string
  startsAt: string
  endsAt: string
  remaining: number
}

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const madridTime = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function daysFor(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  return {
    offset: (first.getDay() + 6) % 7,
    count: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(),
  }
}

function keyFor(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function AvailabilityCalendar({ training, bundle = false, totalSessions = 5, remainingSessions = totalSessions, bundleId }: { training: string; bundle?: boolean; totalSessions?: number; remainingSessions?: number; bundleId?: string }) {
  const loadRequest = useRef(0)
  const [month, setMonth] = useState(() => new Date())
  const [selected, setSelected] = useState(() => keyFor(new Date()))
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [chosenSlots, setChosenSlots] = useState<Slot[]>([])
  const [confirmedBundle, setConfirmedBundle] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const { offset, count } = daysFor(month)
  const today = keyFor(new Date())
  const title = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(month)

  async function loadSlots(date: string) {
    const requestId = ++loadRequest.current
    setSelected(date)
    setSelectedSlot(null)
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch(`/api/bookings?date=${date}&trainingId=${encodeURIComponent(training)}`, { cache: 'no-store' })
      const data = await response.json()
      if (requestId !== loadRequest.current) return
      if (!response.ok) throw new Error(data.error || 'No se han podido cargar los horarios')
      setSlots(data.slots || [])
      if (data.message) setMessage(data.message)
    } catch (error) {
      if (requestId !== loadRequest.current) return
      setSlots([])
      setMessage(error instanceof Error ? error.message : 'No se han podido cargar los horarios')
    } finally {
      if (requestId === loadRequest.current) setLoading(false)
    }
  }

  useEffect(() => {
    void loadSlots(selected)
    return () => { loadRequest.current++ }
    // The selected date intentionally drives the availability request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, training])

  const selectedLabel = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full' }).format(new Date(`${selected}T12:00:00`))
  const availableCount = slots.filter((slot) => slot.remaining > 0).length
  const sortedSlots = useMemo(() => [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [slots])

  async function reserve() {
    if (loading || (bundle ? chosenSlots.length < 1 || confirmedBundle : !selectedSlot)) return
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bundle ? { timeSlotIds: chosenSlots.map((slot) => slot.id), totalSessions, bundleId } : { timeSlotId: selectedSlot }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 409) await loadSlots(selected)
        throw new Error(data.error || 'No se ha podido completar la reserva')
      }
      await loadSlots(selected)
      if (bundle) { setConfirmedBundle(data.bundleId); setChosenSlots([]) }
      setMessage(bundle ? `Reserva confirmada. Te quedan ${data.remainingSessions} sesiones por reservar en tu bono.` : 'Reserva confirmada. Te esperamos en PGL TRAINING.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se ha podido completar la reserva')
    } finally {
      setLoading(false)
    }
  }

  function addSlot() {
    const slot = slots.find((item) => item.id === selectedSlot)
    if (!slot || chosenSlots.length >= remainingSessions) return
    if (chosenSlots.some((item) => item.startsAt < slot.endsAt && item.endsAt > slot.startsAt)) return
    setChosenSlots((items) => [...items, slot].sort((a, b) => a.startsAt.localeCompare(b.startsAt)))
    setSelectedSlot(null)
    setMessage('')
  }

  return (
    <section className="mt-12 border-t border-border pt-8">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 bg-background p-3 sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Calendario de reservas</p>
              <h2 className="mt-2 text-2xl font-bold capitalize tracking-[-0.04em]">{title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Mes anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="border border-border px-3 py-2">←</button>
              <button type="button" aria-label="Mes siguiente" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="border border-border px-3 py-2">→</button>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-7 border-l border-t border-border">
            {WEEKDAYS.map((day) => <div key={day} className="border-b border-r border-border bg-secondary py-3 text-center font-mono text-xs font-bold">{day}</div>)}
            {Array.from({ length: offset }).map((_, index) => <div key={`empty-${index}`} className="min-h-14 sm:min-h-20 border-b border-r border-border bg-secondary/50" />)}
            {Array.from({ length: count }).map((_, index) => {
              const day = index + 1
              const date = new Date(month.getFullYear(), month.getMonth(), day)
              const key = keyFor(date)
              const past = key < today
              const chosen = key === selected
              return <button key={key} type="button" disabled={past || loading} onClick={() => setSelected(key)} className={`min-h-14 sm:min-h-20 border-b border-r border-border min-w-0 p-1 sm:p-2 text-left transition-colors ${chosen ? 'bg-accent text-accent-foreground' : 'bg-background hover:bg-secondary'} ${past ? 'cursor-not-allowed opacity-35' : ''}`}><span className="font-mono text-xs font-bold">{day}</span>{key === today && <span className="mt-2 block text-[10px] font-semibold uppercase tracking-wide">Hoy</span>}</button>
            })}
          </div>
        </div>

        <div className="min-w-0 bg-background p-3 sm:p-7">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Horarios disponibles</p>
          <h3 className="mt-2 text-xl font-bold capitalize">{selectedLabel}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{bundle ? 'Selecciona día y hora y añade cada sesión al bono. Puedes confirmar desde una sesión y reservar las demás más adelante.' : 'Horarios publicados por el centro · selecciona una hora y confirma tu reserva.'}</p>
          {loading && <p className="mt-6 text-sm text-muted-foreground">Consultando reservas...</p>}
          {!loading && slots.length === 0 && <p className="mt-6 border border-border p-4 text-sm text-muted-foreground">No hay horarios disponibles para este día.</p>}
          {!loading && slots.length > 0 && <>
            <div className="mt-6 flex items-center gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-2"><span className="size-3 bg-background ring-1 ring-border" /> Libre ({availableCount})</span><span className="flex items-center gap-2"><span className="size-3 bg-muted opacity-50" /> Ocupado</span></div>
            <div className="mt-4 grid max-h-[30rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {sortedSlots.map((slot) => {
                const inBundle = bundle && chosenSlots.some((item) => item.startsAt < slot.endsAt && item.endsAt > slot.startsAt)
                const available = slot.remaining > 0 && !inBundle
                const chosen = selectedSlot === slot.id
                return <button key={slot.id} type="button" disabled={!available || loading} onClick={() => setSelectedSlot(slot.id)} aria-pressed={chosen} className={`flex items-center justify-between border p-3 text-left transition-colors ${chosen ? 'border-accent bg-accent text-accent-foreground' : available ? 'border-border bg-background hover:border-accent' : 'cursor-not-allowed border-border bg-muted opacity-50'}`}><span className="font-mono text-sm font-bold">{madridTime.format(new Date(slot.startsAt))}–{madridTime.format(new Date(slot.endsAt))}</span><span className="text-[11px]">{inBundle ? 'Incluido en el bono' : available ? 'Libre' : 'Ocupado'}</span></button>
              })}
            </div>
            <div className="mt-6"><PrivacyNotice context="booking" /></div>
            <button type="button" disabled={!selectedSlot || loading || (bundle && (chosenSlots.length >= remainingSessions || !!confirmedBundle))} onClick={() => bundle ? addSlot() : void reserve()} className="mt-6 w-full bg-primary px-5 py-4 text-sm font-bold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40">{loading ? 'Procesando...' : bundle ? 'Añadir sesión al bono' : 'Confirmar reserva'}</button>
          </>}
          {bundle && !confirmedBundle && <div className="mt-6 rounded-xl border border-accent/40 p-4">
            <h3 className="font-bold">Tu bono · {chosenSlots.length} seleccionadas · {remainingSessions} disponibles</h3>
            <p className="mt-2 text-sm text-muted-foreground">Te quedarán {remainingSessions - chosenSlots.length} sesiones por reservar después de confirmar.</p>
            <ol className="mt-4 space-y-3">{chosenSlots.map((slot, index) => <li key={slot.id} className="flex items-center justify-between gap-3 text-sm">
              <span>{index + 1}. {new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'medium' }).format(new Date(slot.startsAt))} · {madridTime.format(new Date(slot.startsAt))}–{madridTime.format(new Date(slot.endsAt))}</span>
              <button type="button" disabled={loading} onClick={() => setChosenSlots((items) => items.filter((item) => item.id !== slot.id))} className="min-h-11 shrink-0 underline" aria-label={`Quitar sesión ${index + 1}`}>Quitar</button>
            </li>)}</ol>
            <button type="button" disabled={chosenSlots.length < 1 || loading} onClick={() => void reserve()} className="mt-5 w-full bg-primary px-4 py-4 font-bold text-primary-foreground disabled:opacity-40">{loading ? 'Confirmando…' : `Confirmar ${chosenSlots.length} sesión(es)`}</button>
          </div>}
          {confirmedBundle && <Link href="/mi-cuenta" className="mt-6 block rounded-xl border border-accent p-4 font-bold underline">Ver mi bono y las sesiones pendientes</Link>}
          {message && <p role="status" className="mt-5 border border-accent p-4 text-sm font-semibold">{message}</p>}
        </div>
      </div>
    </section>
  )
}
