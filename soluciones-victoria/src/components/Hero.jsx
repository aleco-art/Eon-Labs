import { BUSINESS } from '../config'
import { WaIcon } from './Icons'
import BoltRain from './BoltRain'

export default function Hero() {
  return (
    <section className="hero2" id="top">
      <BoltRain color="#ea580c" opacity={0.28} />
      <div className="wrap hero2-grid">
        <div>
          <span className="kicker dark">Electricistas · Vélez-Málaga y Axarquía</span>
          <h1>Electricidad segura, <span className="mark">sin sorpresas.</span></h1>
          <p className="lead">Averías, cuadros eléctricos, iluminación, boletines y puntos de recarga. Presupuesto claro antes de empezar.</p>
          <div className="hero-cta">
            <a className="btn lime" href="#presupuesto">Calcular presupuesto</a>
            <a className="btn line" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener"><WaIcon /> WhatsApp</a>
          </div>
          <ul className="facts"><li>Diagnóstico rápido</li><li>Instalaciones homologadas</li><li>Atención a urgencias</li></ul>
        </div>
        <div className="hero-img">
          <img src="./img/cuadro.jpg" alt="Electricista revisando un cuadro eléctrico con un polímetro" width="678" height="452" />
          <div className="float"><span className="bolt">⚡</span><div><b>Revisión de cuadros</b>Protecciones y diferenciales</div></div>
        </div>
      </div>
    </section>
  )
}
