import { useEffect, useState } from 'react'
import { Logo, WaIcon } from './Icons'
import { waUrl } from '../lib/whatsapp'

export default function Header() {
  const [solid, setSolid] = useState(false)
  useEffect(() => { const f = () => setSolid(window.scrollY > 10); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  return (
    <header className={`hdr ${solid ? 'solid' : ''}`}>
      <div className="wrap row">
        <a href="#top" aria-label="Toldos Benalsol, inicio"><Logo /></a>
        <nav><a href="#proyectos">Proyectos</a><a href="#presupuesto">Presupuesto</a><a href="#opiniones">Opiniones</a><a href="#contacto">Contacto</a></nav>
        <a className="btn wa sm" href={waUrl()} target="_blank" rel="noopener"><WaIcon s={17} /> <span>WhatsApp</span></a>
      </div>
    </header>
  )
}
