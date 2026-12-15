import { useCallback, useEffect, useState } from 'react'
import { CATS, PROJECTS } from '../config'
import { Arrow, Close } from './Icons'

export default function Gallery() {
  const [cat, setCat] = useState('all')
  const [open, setOpen] = useState(-1)
  const list = cat === 'all' ? PROJECTS : PROJECTS.filter(p => p.cat === cat)
  const move = useCallback(d => setOpen(i => (i + d + list.length) % list.length), [list.length])
  useEffect(() => {
    if (open < 0) return
    const k = e => { if (e.key === 'Escape') setOpen(-1); if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1) }
    document.body.style.overflow = 'hidden'; addEventListener('keydown', k)
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', k) }
  }, [open, move])
  const cur = list[open]
  return (
    <section className="sec alt" id="proyectos">
      <div className="wrap">
        <div className="head"><span className="kicker">Proyectos</span><h2>Trabajos que hablan por nosotros</h2></div>
        <div className="chips" role="tablist">
          {CATS.map(([id, n]) => <button key={id} role="tab" aria-selected={cat === id} className={cat === id ? 'on' : ''} onClick={() => setCat(id)}>{n}</button>)}
        </div>
        <div className="masonry">
          {list.map((p, i) => (
            <button className="tile" key={p.f} onClick={() => setOpen(i)} aria-label={`Ver ${p.t}`}>
              <img src={`./img/${p.f}`} alt={`${p.t}: ${p.d}`} loading="lazy" />
              <span className="cap"><b>{p.t}</b>{p.d}</span>
            </button>
          ))}
        </div>
      </div>
      {cur && (
        <div className="lb" role="dialog" aria-modal="true" aria-label={cur.t} onClick={() => setOpen(-1)}>
          <button className="lb-x" aria-label="Cerrar"><Close /></button>
          <button className="lb-nav l" aria-label="Anterior" onClick={e => { e.stopPropagation(); move(-1) }}><Arrow dir="left" s={22} /></button>
          <figure onClick={e => e.stopPropagation()}><img src={`./img/${cur.f}`} alt={`${cur.t}: ${cur.d}`} /><figcaption><b>{cur.t}</b> · {cur.d}<span>{open + 1} / {list.length}</span></figcaption></figure>
          <button className="lb-nav r" aria-label="Siguiente" onClick={e => { e.stopPropagation(); move(1) }}><Arrow s={22} /></button>
        </div>
      )}
    </section>
  )
}
