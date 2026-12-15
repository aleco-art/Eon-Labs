import { BUSINESS } from '../config'

export function buildMessage(q, est) {
  const L = ['Hola, he visto vuestra web y quisiera un presupuesto.', '']
  L.push(`• Producto: ${q.product.name}`)
  L.push(`• Medidas: ${q.width} m de ancho × ${q.projection} m de salida`)
  if (q.product.id !== 'lona') L.push(`• Tejido: ${q.fabric.name}`)
  if (!q.product.noMotor) L.push(`• Accionamiento: ${q.motor.name}`)
  L.push(`• Montaje: ${q.install ? 'sí' : 'no, solo fabricación'}`)
  L.push(`• Zona: ${q.zone.name}`)
  L.push(est ? `• Estimación de la web: ${est.lo}–${est.hi} € + IVA` : '• Medidas por confirmar')
  if (q.note.trim()) L.push(`• Detalles: ${q.note.trim()}`)
  if (q.name.trim()) L.push('', `Me llamo ${q.name.trim()}.`)
  return L.join('\n')
}

export const waUrl = (text = 'Hola, quisiera información sobre un toldo.') =>
  `https://wa.me/${BUSINESS.waNumber}?text=${encodeURIComponent(text)}`
