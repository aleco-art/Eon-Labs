import { useState } from 'react'
import { useQuote } from '../quote'
import { sendQuote, canShareFiles, fmtDate } from '../lib/whatsapp'
import { AVAILABILITY } from '../config'
import { WaIcon, PhoneIcon } from './Icons'
import { BUSINESS } from '../config'

export default function Summary() {
  const { q, set, est } = useQuote()
  const [msg, setMsg] = useState('')
  const share = canShareFiles(q.photos)
  const go = async () => {
    const r = await sendQuote(q, est)
    setMsg(r === 'text-only' ? `Se ha abierto WhatsApp con tu pedido. Adjunta tus ${q.photos.length} foto(s) en el chat.` :
      r === 'shared' ? 'Elige WhatsApp y el contacto de Toldos Fernando Nieto para enviarlo.' : '')
  }
  return (
    <aside className="sum">
      <span className="kicker dark">Tu estimación</span>
      <div className="price">{est ? <>{est.lo} – {est.hi} <small>€ + IVA</small></> : '—'}</div>
      {est && <ul className="lines">{est.lines.map(([n, a, b]) => <li key={n}>{n}<b>{Math.round(a / 10) * 10}–{Math.round(b / 10) * 10} €</b></li>)}</ul>}
      <ul className="lines mute">
        <li>Producto<b>{q.product.name}</b></li>
        <li>Medidas<b>{q.width} × {q.projection} m</b></li>
        <li>Cita<b>{q.date ? `${fmtDate(q.date)}${q.slot ? ` · ${q.slot === 'm' ? 'mañana' : 'tarde'}` : ''}` : 'Sin elegir'}</b></li>
        <li>Fotos<b>{q.photos.length}</b></li>
      </ul>
      <input className="in" placeholder="Tu nombre (opcional)" value={q.name} onChange={e => set({ name: e.target.value })} />
      <textarea className="in" placeholder="Cuéntanos algo más (opcional)" value={q.note} onChange={e => set({ note: e.target.value })} />
      <button className="btn wa full" type="button" onClick={go} disabled={!est}><WaIcon />{share ? 'Enviar con fotos por WhatsApp' : 'Enviar por WhatsApp'}</button>
      <a className="btn line full" href={`tel:+34${BUSINESS.phoneMobile.replace(/\s/g, '')}`}><PhoneIcon /> Prefiero llamar</a>
      {msg && <p className="note" role="status">{msg}</p>}
      <p className="fine">Estimación orientativa y sin compromiso. El presupuesto cerrado se confirma tras tomar medidas.</p>
    </aside>
  )
}
