import { BUSINESS } from '../config'
import Logo from './Logo'
import { WaIcon } from './Icons'
export default function Contact() {
  return (
    <section id="contacto" className="sec contact">
      <div className="wrap cgrid">
        <div>
          <Logo light size={56} />
          <h2>Hablemos de tu proyecto</h2>
          <p>Prestamos servicio en toda la provincia de Sevilla y alrededores.</p>
          <ul className="info">
            <li><b>Móvil / WhatsApp</b><a href={`tel:+34${BUSINESS.phoneMobile.replace(/\s/g, '')}`}>{BUSINESS.phoneMobile}</a></li>
            <li><b>Teléfono fijo</b><a href={`tel:+34${BUSINESS.phoneLandline.replace(/\s/g, '')}`}>{BUSINESS.phoneLandline}</a></li>
            <li><b>Dirección</b>{BUSINESS.address}<br />{BUSINESS.city}</li>
          </ul>
          <div className="hero-cta">
            <a className="btn wa" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener"><WaIcon /> Escribir</a>
            <a className="btn ghost" href={BUSINESS.mapsUrl} target="_blank" rel="noopener">Cómo llegar</a>
          </div>
        </div>
      </div>
    </section>
  )
}
