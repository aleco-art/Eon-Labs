import { BUSINESS } from '../config'
import Logo from './Logo'
import { WaIcon } from './Icons'
import BoltRain from './BoltRain'
export default function Contact() {
  return (
    <section id="contacto" className="sec contact">
      <BoltRain color="#ffd166" opacity={0.28} />
      <div className="wrap cgrid">
        <div>
          <Logo light size={52} />
          <h2>¿Hablamos de tu instalación?</h2>
          <p>Atendemos en Vélez-Málaga, la Axarquía y alrededores.</p>
          <ul className="info">
            <li><b>Teléfono / WhatsApp</b><a href={`tel:+34${BUSINESS.phone.replace(/\s/g, '')}`}>{BUSINESS.phone}</a></li>
            <li><b>Dirección</b>{BUSINESS.address}<br />{BUSINESS.city}</li>
            <li><b>Horario</b>Desde las 9:00 · Urgencias por WhatsApp</li>
          </ul>
          <div className="hero-cta">
            <a className="btn wa" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener"><WaIcon /> Escribir</a>
            <a className="btn ghost" href={BUSINESS.mapsUrl} target="_blank" rel="noopener">Cómo llegar</a>
          </div>
        </div>
        <div className="mascot"><img src="./img/mascota.jpg" alt="Electricista sonriente cambiando un enchufe" loading="lazy" /></div>
      </div>
    </section>
  )
}
