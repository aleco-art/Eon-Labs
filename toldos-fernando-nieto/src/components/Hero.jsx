import { BUSINESS } from '../config'
import { WaIcon } from './Icons'

export default function Hero() {
  return (
    <section className="hero" id="top">
      <img src="./img/velas.jpg" alt="Velas de sombra de colores en un patio" className="hero-bg" />
      <div className="hero-shade" />
      <div className="wrap hero-in">
        <span className="kicker">Utrera · Toda la provincia de Sevilla</span>
        <h1>Sombra a tu medida,<br />fabricada e instalada.</h1>
        <p>Toldos, velas, pérgolas y cortinas. Más de 20 años llevando a casa de nuestros clientes calidad y garantía.</p>
        <div className="hero-cta">
          <a className="btn lime" href="#presupuesto">Calcular presupuesto</a>
          <a className="btn ghost" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener"><WaIcon /> WhatsApp</a>
        </div>
        <ul className="hero-facts">
          <li><b>20+</b> años de experiencia</li><li><b>100 %</b> fabricación propia</li><li><b>Con</b> montaje y garantía</li>
        </ul>
      </div>
    </section>
  )
}
