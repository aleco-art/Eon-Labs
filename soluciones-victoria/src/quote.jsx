import { createContext, useContext, useMemo, useState } from 'react'
import { PRODUCTS, URGENCY, ZONES, WEEKEND, MIN_VISIT } from './config'

const Ctx = createContext(null)
export const useQuote = () => useContext(Ctx)

const initial = {
  product: PRODUCTS[0], qty: 1, urgency: URGENCY[0], zone: ZONES[0], weekend: false, ownMaterial: false,
  date: null, slot: null, photos: [], name: '', note: '',
}
const r5 = n => Math.round(n / 5) * 5

export function computeEstimate(q) {
  const qty = q.product.unit ? Math.max(1, +q.qty || 1) : 1
  const f = q.urgency.f * (q.weekend ? WEEKEND : 1) * (q.ownMaterial ? 0.75 : 1)
  const [a, b] = q.product.price
  let lo = a * qty * f, hi = b * qty * f
  lo = Math.max(lo, MIN_VISIT[0]); hi = Math.max(hi, MIN_VISIT[1])
  const lines = [['Mano de obra' + (q.ownMaterial ? '' : ' y material básico'), lo, hi]]
  if (q.zone.add[1]) { lines.push(['Desplazamiento', q.zone.add[0], q.zone.add[1]]); lo += q.zone.add[0]; hi += q.zone.add[1] }
  return { qty, lo: r5(lo), hi: r5(hi), lines }
}

export function QuoteProvider({ children }) {
  const [q, setQ] = useState(initial)
  const api = useMemo(() => ({
    q, est: computeEstimate(q),
    set: patch => setQ(s => ({ ...s, ...patch })),
    addPhotos: files => setQ(s => ({ ...s, photos: [...s.photos, ...files].slice(0, 6) })),
    removePhoto: i => setQ(s => ({ ...s, photos: s.photos.filter((_, k) => k !== i) })),
  }), [q])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
