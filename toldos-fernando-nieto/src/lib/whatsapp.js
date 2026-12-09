import { BUSINESS, AVAILABILITY } from '../config'

export const fmtDate = iso => cap(fmt(iso))
const cap = s => s.replace(/^./, c => c.toUpperCase())
const fmt = iso => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function buildMessage(q, est) {
  const L = ['Hola, quisiera un presupuesto de toldos.', '']
  L.push(`• Producto: ${q.product.name}`)
  L.push(`• Medidas: ${q.width} m de ancho × ${q.projection} m de salida`)
  if (q.product.id !== 'lona') L.push(`• Tejido: ${q.fabric.name}`)
  if (!q.product.noMotor) L.push(`• Accionamiento: ${q.motor.name}`)
  L.push(`• Montaje: ${q.install ? `sí${q.tall ? ' (altura superior a 3 m)' : ''}` : 'solo fabricación'}`)
  L.push(`• Zona: ${q.zone.name}`)
  if (q.date) L.push(`• Cita preferida: ${fmtDate(q.date)}${q.slot ? ` – ${AVAILABILITY.slots[q.slot]}` : ''}`)
  L.push(est ? `• Estimación de la web: ${est.lo}–${est.hi} € + IVA` : '• Medidas por confirmar')
  if (q.photos.length) L.push(`• Fotos del lugar: ${q.photos.length} (adjuntas)`)
  if (q.note.trim()) L.push(`• Detalles: ${q.note.trim()}`)
  if (q.name.trim()) L.push('', `Me llamo ${q.name.trim()}.`)
  return L.join('\n')
}

export const waUrl = text => `https://wa.me/${BUSINESS.waNumber}?text=${encodeURIComponent(text)}`

/* Con fotos: la hoja "Compartir" del móvil permite adjuntarlas (hay que elegir WhatsApp y el contacto).
   Sin soporte (ordenador): se abre el chat con el texto y se avisa de adjuntar las fotos a mano. */
export const canShareFiles = photos => photos.length > 0 && typeof navigator !== 'undefined' &&
  !!navigator.canShare && navigator.canShare({ files: photos })

export async function sendQuote(q, est) {
  const text = buildMessage(q, est)
  if (canShareFiles(q.photos)) {
    try { await navigator.share({ files: q.photos, text, title: 'Presupuesto de toldos' }); return 'shared' }
    catch (e) { if (e.name === 'AbortError') return 'cancelled' }
  }
  window.open(waUrl(text), '_blank', 'noopener')
  return q.photos.length ? 'text-only' : 'opened'
}
