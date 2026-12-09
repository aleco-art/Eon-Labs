import { motion } from "motion/react";
import { ArrowUpRight, Clock, MapPin, Navigation, Phone, Star } from "lucide-react";
import { useState } from "react";
import { addressLine, business, directionsUrl, googleReviewUrl, mapEmbedUrl } from "../config/business";
import { helloMessage, whatsappLink } from "../lib/whatsapp";
import { GoogleIcon, Logo, WhatsAppIcon } from "./Brand";
import { Reveal } from "./Reveal";

export function Contact() {
  const [mapLoaded, setMapLoaded] = useState(false);

  return (
    <section id="contacto" className="section section--dark contact">
      <div className="container">
        <Reveal className="cta-banner">
          <div className="cta-banner-glow" aria-hidden="true" />
          <span className="eyebrow eyebrow--on-accent">Contacto</span>
          <h2>¿Empezamos tu reforma?</h2>
          <p>Escríbenos o llámanos y te contamos cómo lo haríamos, sin compromiso.</p>
          <div className="cta-banner-actions">
            <a
              href={whatsappLink(helloMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--whatsapp btn--lg"
            >
              <WhatsAppIcon size={20} /> WhatsApp
            </a>
            <a href={business.phoneHref} className="btn btn--dark btn--lg">
              <Phone size={18} /> {business.phoneDisplay}
            </a>
          </div>
        </Reveal>

        <div className="contact-grid">
          <Reveal className="contact-card contact-card--map">
            <div className="map">
              {mapLoaded ? (
                <iframe
                  title={`Mapa de ${business.name}`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="map-placeholder">
                  <motion.span
                    className="map-pin"
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <MapPin size={26} />
                  </motion.span>
                  <button type="button" className="btn btn--glass btn--sm" onClick={() => setMapLoaded(true)}>
                    Ver mapa
                  </button>
                  <small>Carga Google Maps</small>
                </div>
              )}
            </div>
            <div className="contact-card-body">
              <span className="contact-icon">
                <MapPin size={18} />
              </span>
              <div>
                <h3>Dónde estamos</h3>
                <p>{addressLine}</p>
              </div>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="contact-link">
                <Navigation size={15} /> Cómo llegar
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.06} className="contact-card">
            <div className="contact-card-body">
              <span className="contact-icon contact-icon--wa">
                <WhatsAppIcon size={18} />
              </span>
              <div>
                <h3>WhatsApp</h3>
                <p>+34 {business.phoneDisplay}</p>
              </div>
              <a
                href={whatsappLink(helloMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                Abrir chat <ArrowUpRight size={15} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="contact-card">
            <div className="contact-card-body">
              <span className="contact-icon">
                <Phone size={18} />
              </span>
              <div>
                <h3>Teléfono</h3>
                <p>{business.phoneDisplay}</p>
              </div>
              <a href={business.phoneHref} className="contact-link">
                Llamar <ArrowUpRight size={15} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.18} className="contact-card">
            <div className="contact-card-body">
              <span className="contact-icon">
                <Clock size={18} />
              </span>
              <div>
                <h3>Horario</h3>
                <p>{business.hours}</p>
              </div>
              <a href={business.googleProfileUrl} target="_blank" rel="noopener noreferrer" className="contact-link">
                <GoogleIcon size={14} /> Ver ficha en Google
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const footerLinks = [
  { href: "#servicios", label: "Servicios" },
  { href: "#proyectos", label: "Proyectos" },
  { href: "#presupuesto", label: "Calculadora" },
  { href: "#resena", label: "Deja tu reseña" },
  { href: "#contacto", label: "Contacto" },
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>
            {business.category} en {business.address.city} ({business.address.region}).
          </p>
        </div>
        <nav className="footer-links" aria-label="Pie de página">
          {footerLinks.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="footer-contact">
          <a href={business.phoneHref}>
            <Phone size={15} /> {business.phoneDisplay}
          </a>
          <a href={googleReviewUrl()} target="_blank" rel="noopener noreferrer">
            <Star size={15} /> Valóranos en Google
          </a>
          {business.facebookUrl ? (
            <a href={business.facebookUrl} target="_blank" rel="noopener noreferrer">
              Facebook
            </a>
          ) : null}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} {business.name}
        </span>
        <span>Esta web no guarda tus datos: el presupuesto viaja directo a WhatsApp.</span>
      </div>
    </footer>
  );
}
