import { QuoteProvider } from './quote'
import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Gallery from './components/Gallery'
import Calculator from './components/Calculator'
import Reviews from './components/Reviews'
import Contact from './components/Contact'
import { BUSINESS } from './config'
import { Logo, WaIcon } from './components/Icons'
import { waUrl } from './lib/whatsapp'

export default function App() {
  return (
    <QuoteProvider>
      <Header />
      <main>
        <Hero />
        <Services />
        <Gallery />
        <Calculator />
        <Reviews />
        <Contact />
      </main>
      <footer className="ftr"><div className="wrap row"><Logo /><span>© {new Date().getFullYear()} {BUSINESS.name} · Benalmádena, Málaga</span></div></footer>
      <a className="fab" href={waUrl()} target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp"><WaIcon s={28} /><span>¿Hablamos?</span></a>
    </QuoteProvider>
  )
}
