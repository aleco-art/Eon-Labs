import { BUSINESS } from '../config'
import { Stars, WaIcon, Arrow } from './Icons'
import { waUrl } from '../lib/whatsapp'

export default function Hero() {
  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div className="hero-txt">
          <a className="badge" href={BUSINESS.reviewsUrl} target="_blank" rel="noopener">
            <Stars n={5} /> <b>{BUSINESS.rating.toString().replace('.', ',')}</b> · {BUSINESS.reviewCount} reseñas en Google
          </a>
          <h1>Sombra hecha a medida,<br /><em>aquí en Benalmádena.</em></h1>
          <p className="lead">Fabricamos, instalamos y reparamos toldos para casas, terrazas y negocios de la Costa del Sol. Trato directo y cercano: te escuchamos, medimos y te recomendamos lo que de verdad necesitas.</p>
          <div className="ctas">
            <a className="btn dark" href="#presupuesto">Calcular presupuesto <Arrow /></a>
            <a className="btn ghost" href={waUrl()} target="_blank" rel="noopener"><WaIcon /> Escríbenos</a>
          </div>
        </div>
        <figure className="hero-img">
          <img src="./img/p03.jpg" alt="Terraza con vistas al mar cubierta por un toldo de rayas instalado por Toldos Benalsol" />
          <figcaption>Terraza frente al mar · Costa del Sol</figcaption>
        </figure>
      </div>
      <div className="wrap">
        <ul className="trust">
          <li><b>{BUSINESS.rating.toString().replace('.', ',')}/5</b><span>en Google, {BUSINESS.reviewCount} opiniones</span></li>
          <li><b>A medida</b><span>fabricación propia de cada toldo</span></li>
          <li><b>Reparaciones</b><span>lonas, brazos y motores</span></li>
          <li><b>Cerca de ti</b><span>en Benalmádena, C. Almuñécar 90</span></li>
        </ul>
      </div>
    </section>
  )
}
