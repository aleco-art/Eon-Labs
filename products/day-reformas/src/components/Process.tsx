import { motion, useScroll, useSpring } from "motion/react";
import { Calculator, HardHat, Ruler } from "lucide-react";
import { useRef } from "react";
import { WhatsAppIcon } from "./Brand";
import { Reveal, SectionHeading } from "./Reveal";

const steps = [
  {
    icon: <Calculator size={22} />,
    title: "Calcula",
    text: "Elige el tipo de trabajo, los metros y la calidad. En un minuto tienes un rango de precio orientativo.",
  },
  {
    icon: <WhatsAppIcon size={20} />,
    title: "Envíalo por WhatsApp",
    text: "Tu estimación llega con todos los detalles. Puedes añadir fotos o planos en el mismo chat.",
  },
  {
    icon: <Ruler size={22} />,
    title: "Visita y precio cerrado",
    text: "Concretamos una visita para medir, resolver dudas y darte el presupuesto definitivo.",
  },
  {
    icon: <HardHat size={22} />,
    title: "Obra y entrega",
    text: "Coordinamos gremios, compras y plazos hasta dejarlo terminado y limpio.",
  },
];

export function Process() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <section id="proceso" className="section section--light section--tight-top">
      <div className="container">
        <SectionHeading
          eyebrow="Cómo trabajamos"
          title={
            <>
              De la idea a la entrega, <span className="muted">en cuatro pasos.</span>
            </>
          }
        />
        <div className="steps-wrap" ref={ref}>
          <span className="steps-track" aria-hidden="true">
            <motion.span className="steps-fill" style={{ scaleX: progress }} />
          </span>
          <ol className="steps">
            {steps.map((step, index) => (
              <Reveal as="li" key={step.title} delay={0.08 * index} className="step">
                <span className="step-icon">{step.icon}</span>
                <span className="step-number">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
