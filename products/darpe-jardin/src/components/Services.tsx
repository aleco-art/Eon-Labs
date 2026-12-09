import { ArrowRight, Check } from "lucide-react";
import { serviceCards } from "../data/content";
import type { ServiceId } from "../data/quote";
import { serviceIcons } from "./icons";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

export function Services({ onQuote }: { onQuote: (id: ServiceId) => void }) {
  return (
    <section className="section" id="servicios" aria-labelledby="servicios-title">
      <div className="container">
        <SectionHeading
          id="servicios-title"
          eyebrow="Servicios"
          title="Todo lo que necesita tu jardín, en manos de profesionales"
          lead="Del mantenimiento semanal a la poda de palmeras de gran altura: un mismo equipo, con el cuidado de una empresa familiar."
        />
        <div className="services">
          {serviceCards.map((card, i) => {
            const Icon = serviceIcons[card.id];
            return (
              <Reveal as="article" className="service-card" key={card.title} delay={(i % 3) * 80}>
                <div className="service-card__media">
                  <div className="service-card__img">
                    <img
                    src={card.photo.src}
                    alt={card.photo.alt}
                    width={card.photo.width}
                    height={card.photo.height}
                    loading="lazy"
                      style={{ objectPosition: card.focus }}
                    />
                  </div>
                  <span className="service-card__icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                </div>
                <div className="service-card__body">
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                  <ul>
                    {card.points.map((p) => (
                      <li key={p}>
                        <Check size={16} aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="link-button" onClick={() => onQuote(card.id)}>
                    Calcular presupuesto
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
