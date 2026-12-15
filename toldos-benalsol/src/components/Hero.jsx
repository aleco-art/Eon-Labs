import { BUSINESS } from '../config'
import { Stars, WaIcon, PhoneIcon, Arrow } from './Icons'
import { waUrl } from '../lib/whatsapp'

const TYPES = ['Toldos de brazos', 'Toldos cofre', 'Palillería', 'Verticales y screen', 'Cambio de lona', 'Motorización', 'Reparaciones']
const tel = `tel:+34${BUSINESS.phone.replace(/\s/g, '')}`

export default function Hero() {
  return (
    <section className="hero" id="top">
      <img className="hero-bg" src="./img/p03.jpg" alt="Terraza frente al mar con toldo de rayas instalado por Toldos Benalsol" />
      <div className="wrap hero-in">
        <a className="badge" href={BUSINESS.reviewsUrl} target="_blank" rel="noopener">
          <Stars n={5} /> <b>{BUSINESS.rating.toString().replace('.', ',')}</b> en Google · {BUSINESS.reviewCount} reseñas
        </a>
        <h1>Toldos a medida<br />en Benalmádena</h1>
        <p className="lead">Fabricamos, instalamos y reparamos toldos para terrazas, casas y negocios en toda la Costa del Sol.</p>
        <ul className="types">{TYPES.map(t => <li key={t}>{t}</li>)}</ul>
        <div className="ctas">
          <a className="btn sun" href="#presupuesto">Calcula tu presupuesto <Arrow /></a>
          <a className="btn wa" href={waUrl()} target="_blank" rel="noopener"><WaIcon /> WhatsApp</a>
          <a className="btn glass" href={tel}><PhoneIcon /> {BUSINESS.phone}</a>
        </div>
      </div>
      <div className="wrap">
        <ul className="trust">
          <li><b>{BUSINESS.rating.toString().replace('.', ',')} ★</b><span>{BUSINESS.reviewCount} reseñas en Google</span></li>
          <li><b>A medida</b><span>cada toldo para tu espacio</span></li>
          <li><b>Montaje y reparación</b><span>lonas, brazos y motores</span></li>
          <li><b>L–V 8:00–17:00</b><span>C. Almuñécar 90, Benalmádena</span></li>
        </ul>
      </div>
    </section>
  )
}
