import { ArrowRight, CircleCheck, Leaf, Phone } from "lucide-react";
import { business, phoneHref, yearsOfExperience } from "../config";
import { photos } from "../data/content";
import { WhatsAppIcon } from "./icons";

const highlights = ["Presupuesto sin compromiso", "Poda en altura por trepa", "Jardín y piscina, un solo contacto"];

export function Hero() {
  return (
    <section className="hero" id="inicio" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="pill">
            <Leaf size={16} aria-hidden="true" />
            Empresa familiar de jardinería desde {business.foundedYear}
          </p>
          <h1 id="hero-title">
            Jardines y piscinas <span className="accent">impecables</span> en {business.city}
          </h1>
          <p className="hero__lead">
            Mantenimiento de jardines, poda de palmeras y árboles en altura, cuidado de piscinas y creación de jardines.
            Calcula tu presupuesto en un minuto y recíbelo por WhatsApp.
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary btn--lg" href="#presupuesto">
              Calcular presupuesto
              <ArrowRight size={20} aria-hidden="true" />
            </a>
            <a className="btn btn--outline btn--lg" href={phoneHref}>
              <Phone size={20} aria-hidden="true" />
              Llamar al {business.phoneDisplay}
            </a>
          </div>
          <ul className="hero__highlights">
            {highlights.map((h) => (
              <li key={h}>
                <CircleCheck size={18} aria-hidden="true" />
                {h}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero__media">
          <figure className="hero__photo hero__photo--main">
            <img
              src={photos.chalet.src}
              alt={photos.chalet.alt}
              width={photos.chalet.width}
              height={photos.chalet.height}
              fetchPriority="high"
            />
          </figure>
          <figure className="hero__photo hero__photo--side">
            <img src={photos.trepa.src} alt={photos.trepa.alt} width={photos.trepa.width} height={photos.trepa.height} />
          </figure>
          <div className="hero__badge hero__badge--years">
            <strong>+{yearsOfExperience()}</strong>
            <span>
              años cuidando
              <br />
              jardines
            </span>
          </div>
          <a className="hero__badge hero__badge--wa" href="#presupuesto">
            <span className="hero__badge-icon">
              <WhatsAppIcon width={20} height={20} />
            </span>
            <span>
              <strong>Presupuesto en 1 minuto</strong>
              <small>Te llega por WhatsApp</small>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
