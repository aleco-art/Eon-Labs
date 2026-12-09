import { MotionConfig } from "motion/react";
import { Contact, Footer } from "./components/Contact";
import { FloatingActions } from "./components/FloatingActions";
import { Hero } from "./components/Hero";
import { Navbar } from "./components/Navbar";
import { Process } from "./components/Process";
import { Projects } from "./components/Projects";
import { QuoteCalculator } from "./components/QuoteCalculator";
import { ReviewBooster } from "./components/ReviewBooster";
import { Marquee, Services } from "./components/Services";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a href="#presupuesto" className="skip-link">
        Ir a la calculadora de presupuesto
      </a>
      <Navbar />
      <main>
        <Hero />
        <Marquee />
        <Services />
        <Projects />
        <Process />
        <QuoteCalculator />
        <ReviewBooster />
        <Contact />
      </main>
      <Footer />
      <FloatingActions />
    </MotionConfig>
  );
}
