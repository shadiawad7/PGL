'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { isTrainingBundle } from '@/lib/training-format'

interface Training { id: string; title: string; description: string; durationMinutes: number; capacity: number }

export function TrainingCarousel({ trainings }: { trainings: Training[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const cards = [
    ...trainings.filter((item) => !(isTrainingBundle({ id: item.id, name: item.title }) && /(?:^|\D)5(?:\D|$)|\bcinco\b/i.test(`${item.id} ${item.title}`))).map((item) => ({
      id: item.id, title: item.title, description: item.description,
      badge: item.capacity === 1 ? '1 a 1' : `Hasta ${item.capacity}`,
      detail: `${item.durationMinutes} min`, href: `/reservar/${encodeURIComponent(item.id)}`, action: 'Ver horarios',
    })),
    { id: 'bono-5', title: 'Bono de 5 sesiones', description: 'Elige tu entrenamiento y las cinco fechas. Todas tus sesiones, agrupadas en una única reserva.', badge: '5 sesiones', detail: 'Una reserva · Cinco sesiones', href: '/reservar/bono-5', action: 'Elegir mis sesiones' },
  ]

  useEffect(() => {
    const element = track.current
    if (!element) return
    const update = () => setEdges({ start: element.scrollLeft <= 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    element.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); element.removeEventListener('scroll', update) }
  }, [trainings])

  function move(direction: number) {
    const element = track.current
    if (!element) return
    const width = element.firstElementChild?.getBoundingClientRect().width || element.clientWidth
    element.scrollBy({ left: direction * (width + 16), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return <div className="mt-10 sm:mt-16">
    <div className="mb-4 flex items-center justify-between gap-4">
      <p className="text-xs text-white/60">Desliza para descubrir todos los formatos</p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label="Ver entrenamientos anteriores" aria-controls="training-carousel" className="grid size-11 place-items-center rounded-full border border-white/30 transition-colors hover:border-red-400 focus-visible:outline-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-30"><ArrowLeft className="size-5" aria-hidden="true" /></button>
        <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label="Ver más entrenamientos" aria-controls="training-carousel" className="grid size-11 place-items-center rounded-full border border-white/30 transition-colors hover:border-red-400 focus-visible:outline-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-30"><ArrowRight className="size-5" aria-hidden="true" /></button>
      </div>
    </div>
    <div id="training-carousel" ref={track} role="region" aria-label="Entrenamientos y bonos" tabIndex={0} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-1 pb-5 pt-2 focus-visible:outline-2 focus-visible:outline-red-400 [scrollbar-color:#f87171_#ffffff15]">
      {cards.map((card) => <article key={card.id} className="live-training-card group flex min-h-80 w-[85%] shrink-0 snap-start flex-col justify-between gap-8 rounded-xl border border-white/15 bg-black/45 p-6 sm:w-[calc((100%-1rem)/2)] sm:p-7 lg:w-[calc((100%-2rem)/3)]">
        <div className="flex items-start justify-between gap-4"><span className="border border-current/30 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em]">{card.badge}</span><CalendarDays className="size-5 text-accent" aria-hidden="true" /></div>
        <div><h3 className="text-2xl font-bold tracking-[-0.04em]">{card.title}</h3><p className="mt-4 text-sm leading-6 text-muted-foreground">{card.description}</p><p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-accent">{card.detail}</p><Link href={card.href} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-400">{card.action}<ArrowRight className="size-4" aria-hidden="true" /><span className="sr-only"> de {card.title}</span></Link></div>
      </article>)}
    </div>
  </div>
}
