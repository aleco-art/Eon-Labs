import { PRODUCTS, FABRICS, MOTORS, ZONES } from '../config'
import { useQuote } from '../quote'

function Choice({ name, items, value, onChange, cols }) {
  return (
    <div className={`opts ${cols || ''}`}>
      {items.map(o => (
        <label className="opt" key={o.id}>
          <input type="radio" name={name} checked={value.id === o.id} onChange={() => onChange(o)} />
          <span>{o.name}<small>{o.hint}</small></span>
        </label>
      ))}
    </div>
  )
}

export default function Calculator() {
  const { q, set, est } = useQuote()
  const num = k => e => set({ [k]: e.target.value })
  const pick = p => set({ product: p, ...(p.noMotor ? { motor: MOTORS[0] } : {}) })
  return (
    <div className="panel">
      <div className="step"><h3><i>1</i>¿Qué necesitas?</h3><Choice name="prod" items={PRODUCTS} value={q.product} onChange={pick} /></div>
      <div className="step"><h3><i>2</i>Medidas</h3>
        <div className="two">
          <label className="fld">Ancho (m)<input type="number" inputMode="decimal" min="0.5" max="15" step="0.1" value={q.width} onChange={num('width')} /></label>
          <label className="fld">Salida / alto (m)<input type="number" inputMode="decimal" min="0.5" max="8" step="0.1" value={q.projection} onChange={num('projection')} /></label>
        </div>
        <p className="hint">{est ? `${est.m2.toFixed(1)} m²${est.m2 < est.billed ? ` · se factura el mínimo de ${est.billed} m²` : ''}` : 'Introduce medidas entre 0,5 y 15 m (ancho) y 0,5 y 8 m (salida)'}</p></div>
      {q.product.id !== 'lona' && <div className="step"><h3><i>3</i>Tejido</h3><Choice name="fab" cols="three" items={FABRICS} value={q.fabric} onChange={f => set({ fabric: f })} /></div>}
      {!q.product.noMotor && <div className="step"><h3><i>4</i>Accionamiento</h3><Choice name="mot" cols="three" items={MOTORS} value={q.motor} onChange={m => set({ motor: m })} /></div>}
      <div className="step"><h3><i>5</i>Montaje y zona</h3>
        <label className="chk"><input type="checkbox" checked={q.install} onChange={e => set({ install: e.target.checked })} /> Quiero montaje incluido</label>
        {q.install && <label className="chk"><input type="checkbox" checked={q.tall} onChange={e => set({ tall: e.target.checked })} /> Se instala a más de 3 m de altura</label>}
        <Choice name="zone" cols="three" items={ZONES} value={q.zone} onChange={z => set({ zone: z })} />
      </div>
    </div>
  )
}
