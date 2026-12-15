import { useState } from 'react'
import { PRODUCTS, FABRICS, MOTORS, ZONES, BUSINESS } from '../config'
import { useQuote } from '../quote'
import { buildMessage, waUrl } from '../lib/whatsapp'
import { WaIcon, PhoneIcon } from './Icons'

function Choice({ name, items, value, onChange }) {
  return (
    <div className="opts">
      {items.map(o => (
        <label className="opt" key={o.id}>
          <input type="radio" name={name} checked={value.id === o.id} onChange={() => onChange(o)} />
          <span><b>{o.name}</b><small>{o.hint}</small></span>
        </label>
      ))}
    </div>
  )
}
const eur = n => n.toLocaleString('es-ES')

export default function Calculator() {
  const { q, set, est } = useQuote()
  const [copied, setCopied] = useState(false)
  const num = k => e => set({ [k]: e.target.value })
  const pick = p => set({ product: p, ...(p.noMotor ? { motor: MOTORS[0] } : {}) })
  let step = 0
  return (
    <section className="sec" id="presupuesto">
      <div className="wrap">
        <div className="head"><span className="kicker">Presupuesto</span><h2>¿Cuánto costaría tu toldo?</h2>
          <p>Elige, mide y mira una horquilla de precio al momento. Luego nos la mandas por WhatsApp y te confirmamos el precio exacto tras ir a medir, sin compromiso.</p></div>
        <div className="calc">
          <div className="calc-form">
            <fieldset><legend><i>{++step}</i>¿Qué necesitas?</legend><Choice name="prod" items={PRODUCTS} value={q.product} onChange={pick} /></fieldset>
            <fieldset><legend><i>{++step}</i>Medidas aproximadas</legend>
              <div className="two">
                <label className="fld">Ancho<span><input type="number" inputMode="decimal" min="0.5" max="15" step="0.1" value={q.width} onChange={num('width')} />m</span></label>
                <label className="fld">Salida<span><input type="number" inputMode="decimal" min="0.5" max="8" step="0.1" value={q.projection} onChange={num('projection')} />m</span></label>
              </div>
              <p className="hint">{est ? `${est.m2.toFixed(1).replace('.', ',')} m²${est.m2 < est.billed ? ` · mínimo de ${est.billed} m²` : ''}` : 'Ancho entre 0,5 y 15 m · salida entre 0,5 y 8 m'}</p>
            </fieldset>
            {q.product.id !== 'lona' && <fieldset><legend><i>{++step}</i>Tejido</legend><Choice name="fab" items={FABRICS} value={q.fabric} onChange={f => set({ fabric: f })} /></fieldset>}
            {!q.product.noMotor && <fieldset><legend><i>{++step}</i>Accionamiento</legend><Choice name="mot" items={MOTORS} value={q.motor} onChange={m => set({ motor: m })} /></fieldset>}
            <fieldset><legend><i>{++step}</i>Montaje y zona</legend>
              <label className="chk"><input type="checkbox" checked={q.install} onChange={e => set({ install: e.target.checked })} /> Incluir montaje</label>
              <Choice name="zone" items={ZONES} value={q.zone} onChange={z => set({ zone: z })} />
            </fieldset>
          </div>
          <aside className="sum">
            <span className="sum-k">Tu estimación</span>
            <div className="price">{est ? <>{eur(est.lo)}–{eur(est.hi)}<small> € + IVA</small></> : '—'}</div>
            {est && <ul className="lines">{est.lines.map(([n, a, b]) => <li key={n}>{n}<b>{eur(Math.round(a / 10) * 10)}–{eur(Math.round(b / 10) * 10)} €</b></li>)}</ul>}
            <input className="in" placeholder="Tu nombre (opcional)" value={q.name} onChange={e => set({ name: e.target.value })} />
            <textarea className="in" rows="2" placeholder="Algo más que debamos saber (opcional)" value={q.note} onChange={e => set({ note: e.target.value })} />
            <a className={`btn wa full ${est ? '' : 'off'}`} href={est ? waUrl(buildMessage(q, est)) : undefined} target="_blank" rel="noopener" aria-disabled={!est}><WaIcon /> Enviar por WhatsApp</a>
            <a className="btn line full" href={`tel:+34${BUSINESS.phone.replace(/\s/g, '')}`}><PhoneIcon /> Prefiero llamar</a>
            <button className="link" type="button" onClick={() => navigator.clipboard?.writeText(buildMessage(q, est)).then(() => setCopied(true))}>{copied ? 'Copiado ✓' : 'Copiar resumen'}</button>
            <p className="fine">Precio orientativo. El precio exacto se confirma, sin compromiso, tras tomar medidas.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
