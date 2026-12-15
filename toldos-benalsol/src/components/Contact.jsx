import { BUSINESS } from '../config'
import { WaIcon, PhoneIcon, PinIcon, ClockIcon } from './Icons'
import { waUrl } from '../lib/whatsapp'

export default function Contact() {
  return (
    <section className="sec alt" id="contacto">
      <div className="wrap contact">
        <div>
          <span className="kicker">Contacto</span>
          <h2>Pásate, llámanos<br />o escríbenos</h2>
          <p className="lead">Te atendemos personalmente. Cuéntanos qué tienes en mente y te ayudamos a elegir.</p>
          <ul className="info">
            <li><PinIcon /><a href={BUSINESS.mapsUrl} target="_blank" rel="noopener">{BUSINESS.address}<br />{BUSINESS.city}</a></li>
            <li><PhoneIcon /><a href={`tel:+34${BUSINESS.phone.replace(/\s/g, '')}`}>{BUSINESS.phone}</a></li>
            <li><ClockIcon /><span>{BUSINESS.hours}<br /><small>Sábados y domingos cerrado</small></span></li>
          </ul>
          <div className="ctas">
            <a className="btn wa" href={waUrl()} target="_blank" rel="noopener"><WaIcon /> WhatsApp</a>
            <a className="btn line" href={`tel:+34${BUSINESS.phone.replace(/\s/g, '')}`}><PhoneIcon /> Llamar</a>
          </div>
        </div>
        <div className="map"><iframe title="Ubicación de Toldos Benalsol" src={BUSINESS.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
      </div>
    </section>
  )
}
