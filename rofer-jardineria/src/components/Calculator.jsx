import React, { useMemo, useState } from 'react'
import { SERVICES, FREQUENCIES, ZONES, WASTE } from '../config'
import { initialState, estimateLine, totals, buildMessage, waUrl, eur } from '../lib/quote'
import { WaIcon, Icon } from './Icons'

const init = Object.fromEntries(SERVICES.map(s => [s.id, initialState(s)]))

export default function Calculator() {
  const [selected, setSelected] = useState(['jardin'])
  const [states, setStates] = useState(init)
  const [zoneId, setZoneId] = useState('estepona')
  const [waste, setWaste] = useState(true)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const zone = ZONES.find(z => z.id === zoneId)

  const toggle = id => setSelected(sel => sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id])
  const update = (id, patch) => setStates(st => ({ ...st, [id]: { ...st[id], ...patch } }))
  const t = useMemo(() => totals(selected, states, zone, waste), [selected, states, zone, waste])
  const message = buildMessage({ selected, states, zone, waste, name, note })

  return (
    <section id="presupuesto" className="section calc-wrap">
      <div className="wrap">
        <div className="section-head">
          <h2>Calcula tu presupuesto</h2>
          <p>Marca lo que necesitas, ajusta medidas y envíanos el resumen por WhatsApp.</p>
        </div>

        <div className="calc">
          <div className="calc-main">
            <p className="step"><span>1</span> ¿Qué necesitas?</p>
            <div className="chips">
              {SERVICES.map(s => (
                <button key={s.id} type="button" className={'chip' + (selected.includes(s.id) ? ' on' : '')}
                  aria-pressed={selected.includes(s.id)} onClick={() => toggle(s.id)}>
                  <Icon name={s.icon} size={17} /> {s.name}
                </button>
              ))}
            </div>

            {selected.length > 0 && <p className="step"><span>2</span> Ajusta cada trabajo</p>}
            <div className="lines">
              {selected.map(id => {
                const s = SERVICES.find(x => x.id === id)
                const st = states[id]
                const e = estimateLine(s, st, zone, waste)
                return (
                  <div key={id} className="line">
                    <div className="line-head">
                      <span className="ico"><Icon name={s.icon} size={18} /></span>
                      <b>{s.name}</b>
                      <span className="line-price">{e ? `${eur(e.lo)} – ${eur(e.hi)}${e.recurring ? ' /mes' : ''}` : 'A valorar'}</span>
                      <button type="button" className="x" aria-label={`Quitar ${s.name}`} onClick={() => toggle(id)}><Icon name="Minus" size={16} /></button>
                    </div>
                    {s.kind === 'quote' ? (
                      <p className="muted">Lo valoramos en una visita: cuéntanos en los detalles el tamaño de la comunidad o la finca.</p>
                    ) : (
                      <div className="line-fields">
                        {s.unit && (
                          <label className="field">
                            <span>{s.unit}</span>
                            <div className="stepper">
                              <button type="button" aria-label="Menos" onClick={() => update(id, { qty: Math.max(1, st.qty - (s.kind === 'area' ? 25 : 1)) })}><Icon name="Minus" size={16} /></button>
                              <input inputMode="numeric" value={st.qty} onChange={ev => update(id, { qty: ev.target.value.replace(/\D/g, '') })} onBlur={() => update(id, { qty: Math.max(1, Number(st.qty) || 1) })} />
                              <button type="button" aria-label="Más" onClick={() => update(id, { qty: (Number(st.qty) || 0) + (s.kind === 'area' ? 25 : 1) })}><Icon name="Plus" size={16} /></button>
                            </div>
                          </label>
                        )}
                        {s.kind === 'tiers' && (
                          <label className="field">
                            <span>{s.id === 'palmeras' ? 'Altura' : 'Tamaño'}</span>
                            <select value={st.tier} onChange={ev => update(id, { tier: ev.target.value })}>
                              {s.tiers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
                            </select>
                          </label>
                        )}
                        <label className="field">
                          <span>Frecuencia</span>
                          <select value={st.freq} onChange={ev => update(id, { freq: ev.target.value })}>
                            {Object.entries(FREQUENCIES).map(([k, f]) => <option key={k} value={k}>{f.name}</option>)}
                          </select>
                        </label>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <p className="step"><span>3</span> Zona y detalles</p>
            <div className="line-fields">
              <label className="field">
                <span>Zona</span>
                <select value={zoneId} onChange={ev => setZoneId(ev.target.value)}>
                  {ZONES.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Tu nombre (opcional)</span>
                <input value={name} onChange={ev => setName(ev.target.value)} placeholder="Nombre" />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={waste} onChange={ev => setWaste(ev.target.checked)} />
              <span>{WASTE.name} <small>(incluida en el precio)</small></span>
            </label>
            <label className="field full">
              <span>Detalles</span>
              <textarea rows="3" value={note} onChange={ev => setNote(ev.target.value)} placeholder="Ej.: chalet con palmeras altas junto a la piscina, acceso por la parte de atrás…" />
            </label>
          </div>

          <aside className="summary">
            <p className="summary-title">Estimación</p>
            {selected.length === 0 && <p className="muted">Elige al menos un servicio.</p>}
            {t.once[1] > 0 && (
              <div className="total"><small>Trabajos puntuales</small><b>{eur(t.once[0])} – {eur(t.once[1])}</b></div>
            )}
            {t.month[1] > 0 && (
              <div className="total"><small>Mantenimiento</small><b>{eur(t.month[0])} – {eur(t.month[1])}<em> /mes</em></b></div>
            )}
            {t.pending.length > 0 && <p className="muted">A valorar en visita: {t.pending.join(', ')}.</p>}
            <a className={'btn btn-wa btn-block' + (selected.length ? '' : ' disabled')} href={selected.length ? waUrl(message) : undefined}
              target="_blank" rel="noopener" aria-disabled={!selected.length}>
              <WaIcon /> Enviar por WhatsApp
            </a>
            <p className="fine">Precios orientativos sin IVA. El precio final lo confirmamos al ver el jardín, sin compromiso. Puedes añadir fotos en el chat.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
