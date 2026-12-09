import { steps } from "../data/content";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

export function Process() {
  return (
    <section className="section section--tinted" id="como-funciona" aria-labelledby="como-funciona-title">
      <div className="container">
        <SectionHeading
          id="como-funciona-title"
          eyebrow="Cómo funciona"
          title="Pedir presupuesto nunca fue tan fácil"
          lead="Sin formularios eternos ni esperas: hablas directamente con quien va a cuidar tu jardín."
        />
        <ol className="process">
          {steps.map((s, i) => (
            <Reveal as="li" className="process__step" key={s.title} delay={i * 90}>
              <span className="process__number">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
