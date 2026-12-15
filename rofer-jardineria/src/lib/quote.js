import { BUSINESS, FREQUENCIES, SERVICES, WASTE } from '../config'

const r5 = n => Math.round(n / 5) * 5
export const eur = n => n.toLocaleString('es-ES') + ' €'

export const initialState = s => ({ qty: s.qty ?? 1, tier: s.tier ?? null, freq: s.freq })

// Estimación de una línea: { lo, hi, recurring } o null si se valora en persona
export function estimateLine(s, st, zone, waste) {
  if (s.kind === 'quote') return null
  const rate = s.kind === 'tiers' ? s.tiers.find(t => t.id === st.tier).rate : s.rate
  const qty = s.unit ? Math.max(1, Number(st.qty) || 0) : 1
  let lo = Math.max(s.min, rate[0] * qty)
  let hi = Math.max(lo * 1.25, rate[1] * qty)
  let k = zone.factor
  if (waste && s.id !== 'piscina') k *= 1 + WASTE.factor
  const f = FREQUENCIES[st.freq]
  k *= f.visits * f.factor
  return { lo: r5(lo * k), hi: r5(hi * k), recurring: f.recurring }
}

export function totals(selected, states, zone, waste) {
  const t = { once: [0, 0], month: [0, 0], pending: [] }
  for (const id of selected) {
    const s = SERVICES.find(x => x.id === id)
    const e = estimateLine(s, states[id], zone, waste)
    if (!e) { t.pending.push(s.name); continue }
    const bucket = e.recurring ? t.month : t.once
    bucket[0] += e.lo; bucket[1] += e.hi
  }
  return t
}

export function buildMessage({ selected, states, zone, waste, name, note }) {
  const L = ['Hola Rofer, quisiera un presupuesto para:', '']
  for (const id of selected) {
    const s = SERVICES.find(x => x.id === id)
    const st = states[id]
    const parts = []
    if (s.kind === 'tiers') parts.push(s.tiers.find(t => t.id === st.tier).name)
    if (s.unit) parts.push(`${s.unit}: ${st.qty}`)
    parts.push(FREQUENCIES[st.freq].name.toLowerCase())
    const e = estimateLine(s, st, zone, waste)
    const price = e ? ` → ${e.lo}–${e.hi} €${e.recurring ? '/mes' : ''}` : ' → a valorar'
    L.push(`• ${s.name} (${parts.join(', ')})${price}`)
  }
  L.push('', `• Zona: ${zone.name}`)
  if (waste) L.push(`• Con ${WASTE.name.toLowerCase()}`)
  if (note.trim()) L.push(`• Detalles: ${note.trim()}`)
  L.push('', 'Estimación hecha en la web, sin IVA. ¿Cuándo podríais pasar a verlo?')
  if (name.trim()) L.push('', `Soy ${name.trim()}.`)
  return L.join('\n')
}

export const waUrl = (text = 'Hola Rofer, quería pediros información.') =>
  `https://wa.me/${BUSINESS.waNumber}?text=${encodeURIComponent(text)}`
