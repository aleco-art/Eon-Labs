import { QuoteProvider } from './quote'
import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Calculator from './components/Calculator'
import PhotoUpload from './components/PhotoUpload'
import Availability from './components/Availability'
import Summary from './components/Summary'
import Reviews from './components/Reviews'
import Contact from './components/Contact'
import { BUSINESS } from './config'
import { WaIcon } from './components/Icons'
import BoltRain from './components/BoltRain'

export default function App() {
  return (
    <QuoteProvider>
      <Header />
      <main>
        <Hero />
        <Services />
        <section id="presupuesto" className="sec quote">
          <BoltRain color="#ffd166" opacity={0.3} count={16} />
          <div className="wrap">
            <div className="head"><span className="kicker lime">Presupuesto</span><h2>Calcula el presupuesto en 3s</h2></div>
            <div className="qgrid">
              <div className="qcol"><Calculator /><PhotoUpload /><Availability /></div>
              <Summary />
            </div>
          </div>
        </section>
        <Reviews />
        <Contact />
      </main>
      <footer className="ftr"><div className="wrap"><span>© {new Date().getFullYear()} {BUSINESS.name}</span><span>Vélez-Málaga · Málaga</span></div></footer>
      <a className="fab" href={`https://wa.me/${BUSINESS.waNumber}`} target="_blank" rel="noopener" aria-label="WhatsApp"><WaIcon /></a>
    </QuoteProvider>
  )
}
