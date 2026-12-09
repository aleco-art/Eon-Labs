import { MapPin, Navigation, Phone } from "lucide-react";
import { business, defaultWhatsappMessage, fullAddress, mapsEmbedSrc, mapsHref, phoneHref, whatsappHref } from "../config";
import { WhatsAppIcon } from "./icons";
import { Reveal } from "./Reveal";

export function Contact() {
  return (
    <section className="section contact" id="contacto" aria-labelledby="contacto-title">
      <div className="container contact__inner">
        <Reveal className="contact__card">
          <p className="eyebrow eyebrow--light">Contacto</p>
          <h2 id="contacto-title">¿Hablamos de tu jardín?</h2>
          <p className="contact__lead">
            Llámanos o escríbenos por WhatsApp y te asesoramos sin compromiso. Si lo prefieres, calcula antes tu presupuesto.
          </p>
          <ul className="contact__list">
            <li>
              <a href={phoneHref} className="contact__item">
                <span className="contact__icon">
                  <Phone size={22} aria-hidden="true" />
                </span>
                <span>
                  <small>Teléfono</small>
                  <strong>{business.phoneDisplay}</strong>
                </span>
              </a>
            </li>
            <li>
              <a href={whatsappHref(defaultWhatsappMessage)} target="_blank" rel="noopener noreferrer" className="contact__item">
                <span className="contact__icon contact__icon--wa">
                  <WhatsAppIcon width={22} height={22} />
                </span>
                <span>
                  <small>WhatsApp</small>
                  <strong>Escríbenos ahora</strong>
                </span>
              </a>
            </li>
            <li>
              <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="contact__item">
                <span className="contact__icon">
                  <MapPin size={22} aria-hidden="true" />
                </span>
                <span>
                  <small>Dirección</small>
                  <strong>{fullAddress}</strong>
                </span>
              </a>
            </li>
          </ul>
          <div className="contact__actions">
            <a className="btn btn--light btn--lg" href="#presupuesto">
              Calcular presupuesto
            </a>
            <a className="btn btn--outline-light btn--lg" href={mapsHref} target="_blank" rel="noopener noreferrer">
              <Navigation size={18} aria-hidden="true" />
              Cómo llegar
            </a>
          </div>
        </Reveal>
        <Reveal className="contact__map" delay={120}>
          <iframe
            title={`Mapa: ${business.name} en ${business.city}`}
            src={mapsEmbedSrc}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </Reveal>
      </div>
    </section>
  );
}
