import { Phone } from "lucide-react";
import { defaultWhatsappMessage, phoneHref, whatsappHref } from "../config";
import { WhatsAppIcon } from "./icons";

export function FloatingContact() {
  const wa = whatsappHref(defaultWhatsappMessage);
  return (
    <>
      <a className="fab" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
        <WhatsAppIcon width={30} height={30} />
        <span className="fab__tooltip">¿Hablamos?</span>
      </a>
      <nav className="mobile-bar" aria-label="Contacto rápido">
        <a href={phoneHref} className="mobile-bar__call">
          <Phone size={20} aria-hidden="true" />
          Llamar
        </a>
        <a href="#presupuesto" className="mobile-bar__quote">
          Presupuesto
        </a>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="mobile-bar__wa">
          <WhatsAppIcon width={20} height={20} />
          WhatsApp
        </a>
      </nav>
    </>
  );
}
