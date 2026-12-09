import { useState } from "react";
import { Contact } from "./components/Contact";
import { Faq } from "./components/Faq";
import { FloatingContact } from "./components/FloatingContact";
import { Footer } from "./components/Footer";
import { Gallery } from "./components/Gallery";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Process } from "./components/Process";
import { QuoteCalculator, type QuotePreset } from "./components/QuoteCalculator";
import { Services } from "./components/Services";
import { TrustBar } from "./components/TrustBar";
import { WhyUs } from "./components/WhyUs";
import type { ServiceId } from "./data/quote";

export default function App() {
  const [preset, setPreset] = useState<QuotePreset | null>(null);

  function startQuote(id: ServiceId) {
    setPreset({ id, nonce: Date.now() });
    document.getElementById("presupuesto")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <a className="skip-link" href="#presupuesto">
        Saltar a la calculadora de presupuesto
      </a>
      <Header />
      <main>
        <Hero />
        <TrustBar />
        <Services onQuote={startQuote} />
        <Process />
        <QuoteCalculator preset={preset} />
        <WhyUs />
        <Gallery />
        <Faq />
        <Contact />
      </main>
      <Footer />
      <FloatingContact />
    </>
  );
}
