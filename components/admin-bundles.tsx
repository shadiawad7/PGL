'use client'

import { useState } from 'react'
import type { BookingBundle } from '@/lib/booking-bundles'
import { isTrainingBundle } from '@/lib/training-format'

interface Props {
  bundles: BookingBundle[]
  users: { id: string; name: string; email: string }[]
  trainings: { id: string; name: string; active: boolean }[]
  refresh: () => Promise<void>
}
export function AdminBundles({ bundles, users, trainings, refresh }: Props) {
  const [editing, setEditing] = useState<BookingBundle | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const formats = trainings.filter((item) => !isTrainingBundle(item))
  const current = editing && editing !== 'new' ? editing : null
  const locked = !!current?.bookingIds.length
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await send(current ? 'PATCH' : 'POST', { id: current?.id, userId: locked ? current?.userId : form.get('userId'), trainingTypeId: locked ? current?.trainingTypeId : form.get('trainingTypeId'), totalSessions: Number(form.get('totalSessions')) })
  }
  async function send(method: string, body: object) {
    if (busy) return
    setBusy(true); setMessage('')
    try {
      const response = await fetch('/api/admin/bundles', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar.')
      setEditing(null); setMessage(method === 'DELETE' ? 'Bono eliminado. Las sesiones se conservan como reservas sueltas.' : 'Bono guardado.')
      await refresh()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Error de conexión.') }
    finally { setBusy(false) }
  }
  const filtered = bundles.filter((bundle) => { const client = users.find((item) => item.id === bundle.userId); return `${client?.name} ${client?.email} ${bundle.id}`.toLowerCase().includes(search.toLowerCase()) })
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl font-bold">Bonos de clientes</h2><p className="mt-2 text-sm text-muted-foreground">Asigna bonos de 5 o 10 sesiones. Los clientes podrán elegir sus fechas desde Mi cuenta.</p></div><button disabled={busy} onClick={() => { setEditing('new'); setMessage('') }} className="min-h-11 rounded bg-primary px-4 font-bold text-primary-foreground">Añadir bono</button></div>
    <label className="grid max-w-lg gap-2 text-sm">Buscar cliente o referencia<input value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-11 rounded border border-border bg-background p-3" /></label>
    {message && <p role="status" className="border border-border p-4 text-sm">{message}</p>}
    {editing && <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-background p-5">
      <h3 className="text-lg font-bold">{current ? 'Editar bono' : 'Nuevo bono'}</h3>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="grid gap-2 text-sm">Cliente<select name="userId" required disabled={locked || busy} defaultValue={current?.userId || ''} className="min-h-11 rounded border bg-background p-2"><option value="" disabled>Selecciona cliente</option>{users.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.email}</option>)}</select></label>
        <label className="grid gap-2 text-sm">Entrenamiento<select name="trainingTypeId" required disabled={locked || busy} defaultValue={current?.trainingTypeId || ''} className="min-h-11 rounded border bg-background p-2"><option value="" disabled>Selecciona entrenamiento</option>{formats.filter((item) => item.active || item.id === current?.trainingTypeId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="grid gap-2 text-sm">Total de sesiones<select name="totalSessions" defaultValue={current?.totalSessions || 5} disabled={busy} className="min-h-11 rounded border bg-background p-2"><option value={5} disabled={(current?.usedSessions || 0) > 5}>5 sesiones</option><option value={10}>10 sesiones</option></select></label>
      </div>
      {locked && <p className="text-sm text-muted-foreground">Ya tiene sesiones vinculadas: puedes cambiar el total, pero no el cliente ni el entrenamiento.</p>}
      <div className="flex gap-3"><button disabled={busy} className="min-h-11 rounded bg-primary px-4 font-bold text-primary-foreground">{busy ? 'Guardando…' : 'Guardar bono'}</button><button type="button" disabled={busy} onClick={() => setEditing(null)} className="min-h-11 px-4 underline">Cancelar</button></div>
    </form>}
    <div className="grid gap-4 lg:grid-cols-2">{filtered.map((bundle) => {
      const client = users.find((item) => item.id === bundle.userId)
      return <article key={bundle.id} className="rounded-xl border border-border bg-background p-5"><h3 className="text-lg font-bold">Bono de {bundle.totalSessions} sesiones · {client?.name || 'Cliente'}</h3><p className="mt-1 break-all text-sm text-muted-foreground">{client?.email}</p><p className="mt-2 text-sm">{formats.find((item) => item.id === bundle.trainingTypeId)?.name || 'Entrenamiento pendiente'}</p><p className="mt-3 font-semibold">{bundle.usedSessions} reservadas · {Math.max(0, bundle.totalSessions - bundle.usedSessions)} pendientes</p><p className="mt-2 break-all text-xs text-muted-foreground">Referencia: {bundle.id}</p><div className="mt-4 flex gap-4"><button disabled={busy} onClick={() => { setEditing(bundle); setMessage('') }} className="min-h-11 underline">Editar</button><button disabled={busy} onClick={() => { if (window.confirm('¿Eliminar este bono? Se perderán las sesiones pendientes del bono. Las reservas ya realizadas se conservarán como sesiones sueltas y NO se cancelarán.')) void send('DELETE', { id: bundle.id }) }} className="min-h-11 text-red-400 underline">Eliminar bono</button></div></article>
    })}</div>
    {!filtered.length && <p className="text-sm text-muted-foreground">No hay bonos que mostrar.</p>}
  </section>
}
