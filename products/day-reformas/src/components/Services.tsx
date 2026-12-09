import { ArrowUpRight } from "lucide-react";
import type { PointerEvent } from "react";
import { projects } from "../data/projects";
import { marqueeItems, services } from "../data/services";
import { Reveal, SectionHeading } from "./Reveal";

const heroImage = projects.find((project) => project.id === "techo-discos")!;

export function Marquee() {
  const items = [...marqueeItems, ...marqueeItems];
  return (
    <div className="marquee" aria-label="Lo que hacemos">
      <div className="marquee-track">
        {items.map((item, index) => (
          <span key={`${item}-${index}`} aria-hidden={index >= marqueeItems.length}>
            {item}
            <i aria-hidden="true">✦</i>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Sigue al cursor con un foco de luz, guardando su posición en variables CSS. */
function trackSpotlight(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--y", `${event.clientY - rect.top}px`);
}

export function Services() {
  return (
    <section id="servicios" className="section section--light">
      <div className="container">
        <SectionHeading
          eyebrow="Servicios"
          title={
            <>
              Todo lo que necesita tu obra, <span className="muted">con un solo equipo.</span>
            </>
          }
          text="Desde una reforma de baño hasta una vivienda nueva. Lo que pide tu proyecto, bajo un mismo plan."
        />

        <div className="bento">
          {services.map((service, index) => {
            const Icon = service.icon;
            return (
              <Reveal
                key={service.id}
                as="article"
                delay={0.05 * index}
                className={`bento-card bento-card--${service.size}`}
              >
                <div className="bento-inner" onPointerMove={trackSpotlight}>
                  {service.size === "hero" ? (
                    <img
                      className="bento-photo"
                      src={heroImage.thumb}
                      alt=""
                      width={heroImage.width}
                      height={heroImage.height}
                      loading="lazy"
                    />
                  ) : null}
                  <span className="bento-icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <div className="bento-text">
                    <h3>{service.title}</h3>
                    <p>{service.text}</p>
                  </div>
                  {service.size === "hero" ? (
                    <a href="#presupuesto" className="bento-link">
                      Calcula tu reforma <ArrowUpRight size={16} />
                    </a>
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
