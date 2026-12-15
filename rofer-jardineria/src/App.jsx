import React from 'react'
import { BUSINESS, SERVICES } from './config'
import { waUrl } from './lib/quote'
import { WaIcon, PhoneIcon, Icon } from './components/Icons'
import Calculator from './components/Calculator'


const Logo = () => (
  <a href="#top" className="logo" aria-label="Rofer, inicio">
    <span className="logo-mark"><Icon name="Leaf" size={18} /></span>
    <span><b>ROFER</b><small>Jardinería y multiservicios</small></span>
  </a>
)

const HERO_LIST = ['Jardines', 'Poda de palmeras y árboles', 'Tala', 'Desbroce', 'Riego', 'Piscinas']

const GROUPS = [
  { name: 'Jardín', text: 'Mantenimiento periódico o puntual para que el jardín esté siempre cuidado.' },
  { name: 'Poda', text: 'Setos, árboles y palmeras de cualquier altura. Trabajamos con equipo de escalada.' },
  { name: 'Parcelas', text: 'Desbroce, riego y tratamientos para parcelas, fincas y terrenos.' },
  { name: 'Piscinas', text: 'Piscinas privadas y de comunidad, y el mantenimiento completo de zonas comunes.' },
]

export default function App() {
  return (
    <>
      <header className="header">
        <div className="wrap header-in">
          <Logo />
          <nav className="nav">
            <a href="#servicios">Servicios</a>
            <a href="#presupuesto">Presupuesto</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <a className="btn btn-wa btn-sm" href={waUrl()} target="_blank" rel="noopener"><WaIcon /> <span>WhatsApp</span></a>
        </div>
      </header>

      <main id="top">
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow"><Icon name="MapPin" size={16} /> Estepona · Desde {BUSINESS.since}</p>
            <h1>Mantenimiento de jardines, poda de palmeras y piscinas en Estepona.</h1>
            <p className="lead">Cuidamos casas, comunidades y fincas: siega, poda, tala, desbroce, riego, plagas y limpieza de piscinas. Calcula el precio aquí y escríbenos por WhatsApp.</p>
            <ul className="hero-list">
              {HERO_LIST.map(s => <li key={s}><Icon name="Check" size={16} /> {s}</li>)}
            </ul>
            <div className="cta-row">
              <a className="btn btn-primary" href="#presupuesto"><Icon name="Calculator" size={18} /> Calcular presupuesto</a>
              <a className="btn btn-ghost" href={`tel:${BUSINESS.tel}`}><PhoneIcon /> {BUSINESS.phone}</a>
            </div>
          </div>
          <figure className="hero-img">
            <img src="./img/piscina-jardin.jpg" alt="Jardín con césped recién cortado y piscina mantenida por Rofer" />
            <figcaption><Icon name="Sprout" size={16} /> Césped, olivos y piscina: un mantenimiento completo</figcaption>
          </figure>
        </section>

        <section id="servicios" className="section wrap">
          <div className="section-head">
            <h2>Servicios</h2>
            <p>Todo lo que necesita un jardín en la Costa del Sol, con el mismo equipo.</p>
          </div>
          <div className="groups">
            {GROUPS.map(g => (
              <article key={g.name} className="group">
                <h3>{g.name}</h3>
                <p>{g.text}</p>
                <ul>
                  {SERVICES.filter(s => s.group === g.name).map(s => (
                    <li key={s.id}><span className="ico"><Icon name={s.icon} size={18} /></span><span><b>{s.name}</b><small>{s.desc}</small></span></li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="photos">
            <figure><img src="./img/palmera.jpg" alt="Poda de una palmera en altura con motosierra" loading="lazy" /><figcaption>Poda de palmeras en altura</figcaption></figure>
            <figure><img src="./img/setos.jpg" alt="Recorte de setos con cortasetos" loading="lazy" /><figcaption>Recorte de setos</figcaption></figure>
            <div className="steps">
              <h3>Cómo trabajamos</h3>
              <ol>
                <li><span><b>Calcula</b> un precio orientativo en la web.</span></li>
                <li><span><b>Escríbenos</b> por WhatsApp con el resumen y alguna foto.</span></li>
                <li><span><b>Pasamos a verlo</b> y te damos un precio cerrado, sin compromiso.</span></li>
              </ol>
            </div>
          </div>
        </section>

        <Calculator />

        <section id="contacto" className="section wrap contact">
          <div>
            <h2>Hablamos</h2>
            <p>Jardineros en Estepona desde {BUSINESS.since}. Llámanos o escríbenos por WhatsApp. Respondemos lo antes posible, también con fotos de tu jardín.</p>
          </div>
          <div className="contact-cards">
            <a className="ccard" href={waUrl()} target="_blank" rel="noopener"><WaIcon /><span><small>WhatsApp</small>{BUSINESS.phone}</span></a>
            <a className="ccard" href={`tel:${BUSINESS.tel}`}><PhoneIcon /><span><small>Teléfono</small>{BUSINESS.phone}</span></a>
            <a className="ccard" href={BUSINESS.maps} target="_blank" rel="noopener"><Icon name="MapPin" /><span><small>{BUSINESS.address}</small>{BUSINESS.area}</span></a>
          </div>
        </section>
      </main>

      <footer className="footer wrap">
        <Logo />
        <p>© {new Date().getFullYear()} {BUSINESS.fullName} · {BUSINESS.address}</p>
      </footer>

      <a className="wa-float" href={waUrl()} target="_blank" rel="noopener" aria-label="Escribir por WhatsApp"><WaIcon /></a>
    </>
  )
}
