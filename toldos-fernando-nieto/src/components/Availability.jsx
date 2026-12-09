import { useMemo, useState } from 'react'
import { AVAILABILITY as A } from '../config'
import { useQuote } from '../quote'

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export function slotsFor(date) {
  const s = iso(date)
  if (A.closedDates.includes(s) || A.busyDates.includes(s)) return []
  if (A.limitedDates.includes(s)) return ['m']
  return A.weekly[date.getDay()]
}

export default function Availability() {
  const { q, set } = useQuote()
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }, [])
  const earliest = new Date(today); earliest.setDate(today.getDate() + A.leadDays)
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const first = (view.getDay() + 6) % 7
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))]
  const canPrev = view > new Date(today.getFullYear(), today.getMonth(), 1)
  const move = n => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))
  const sel = q.date
  const selSlots = sel ? slotsFor(new Date(sel + 'T00:00')) : []

  return (
    <div className="panel">
      <h3><i>7</i>¿Cuándo te viene bien la visita o el montaje?</h3>
      <div className="cal-head">
        <button type="button" onClick={() => move(-1)} disabled={!canPrev} aria-label="Mes anterior">←</button>
        <b>{view.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())}</b>
        <button type="button" onClick={() => move(1)} aria-label="Mes siguiente">→</button>
      </div>
      <div className="cal">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <span className="dow" key={d}>{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const slots = slotsFor(d), off = d < earliest || slots.length === 0, s = iso(d)
          const cls = off ? 'off' : slots.length === 1 ? 'lim' : 'free'
          return <button type="button" key={i} disabled={off} className={`day ${cls} ${sel === s ? 'sel' : ''}`}
            onClick={() => set({ date: s, slot: slots[0] === 'm' && slots.length === 1 ? 'm' : null })}
            aria-label={d.toLocaleDateString('es-ES', { dateStyle: 'full' })} aria-pressed={sel === s}>{d.getDate()}</button>
        })}
      </div>
      <ul className="legend"><li><i className="free" />Disponible</li><li><i className="lim" />Solo mañana</li><li><i className="off" />No disponible</li></ul>
      {sel && <div className="slots">
        {selSlots.map(s => <label className="opt" key={s}><input type="radio" name="slot" checked={q.slot === s} onChange={() => set({ slot: s })} /><span>{A.slots[s]}</span></label>)}
      </div>}
      <p className="hint">Es una preferencia: te confirmamos la cita por WhatsApp.</p>
    </div>
  )
}
