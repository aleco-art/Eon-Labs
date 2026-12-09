import Logo from './Logo'
import { BUSINESS } from '../config'
import { WaIcon } from './Icons'

export default function Header() {
  return (
    <header className="hdr">
      <div className="wrap hdr-in">
        <a href="#top" aria-label="Inicio"><Logo /></a>
        <nav aria-label="Principal">
          <a href="#servicios">Productos</a><a href="#presupuesto">Presupuesto</a><a href="#trabajos">Trabajos</a><a href="#contacto">Contacto</a>
        </nav>
        <a className="btn wa sm" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener"><WaIcon /> <span className="hide-s">WhatsApp</span></a>
      </div>
    </header>
  )
}
