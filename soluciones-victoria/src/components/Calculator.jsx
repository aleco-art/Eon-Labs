import { PRODUCTS, URGENCY, ZONES } from '../config'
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
  const { q, set } = useQuote()
  const step = n => Math.max(1, Math.min(200, (+q.qty || 1) + n))
  let n = 1
  return (
    <div className="panel">
      <div className="step"><h3><i>{n++}</i>¿Qué necesitas?</h3><Choice name="prod" items={PRODUCTS} value={q.product} onChange={p => set({ product: p, qty: p.unit === 'm²' ? 60 : 1 })} /></div>
      {q.product.unit && <div className="step"><h3><i>{n++}</i>¿Cuántos {q.product.unit}?</h3>
        <div className="qty">
          <button type="button" aria-label="Menos" onClick={() => set({ qty: step(q.product.unit === 'm²' ? -5 : -1) })}>−</button>
          <output>{q.qty}</output>
          <button type="button" aria-label="Más" onClick={() => set({ qty: step(q.product.unit === 'm²' ? 5 : 1) })}>+</button>
          <em>{q.product.unit}</em>
        </div></div>}
      <div className="step"><h3><i>{n++}</i>¿Para cuándo?</h3><Choice name="urg" cols="three" items={URGENCY} value={q.urgency} onChange={u => set({ urgency: u })} />
        <label className="chk" style={{ marginTop: '.9rem' }}><input type="checkbox" checked={q.weekend} onChange={e => set({ weekend: e.target.checked })} /> Sábado tarde, domingo o festivo (+25 %)</label></div>
      <div className="step"><h3><i>{n++}</i>¿Dónde?</h3><Choice name="zone" cols="three" items={ZONES} value={q.zone} onChange={z => set({ zone: z })} />
        <label className="chk" style={{ marginTop: '.9rem' }}><input type="checkbox" checked={q.ownMaterial} onChange={e => set({ ownMaterial: e.target.checked })} /> Aporto yo el material (−25 %)</label></div>
    </div>
  )
}
