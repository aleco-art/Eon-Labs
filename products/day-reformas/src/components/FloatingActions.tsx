import { AnimatePresence, motion } from "motion/react";
import { Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { business } from "../config/business";
import { helloMessage, whatsappLink } from "../lib/whatsapp";
import { WhatsAppIcon } from "./Brand";

/** Botón flotante de WhatsApp (escritorio) y barra fija de contacto (móvil). */
export function FloatingActions() {
  const [pastHero, setPastHero] = useState(false);
  const [inCalculator, setInCalculator] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // En móvil la calculadora tiene su propia barra con el precio: ahí ocultamos la de contacto.
  useEffect(() => {
    const form = document.querySelector(".calc-form");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) => setInCalculator(entry?.isIntersecting ?? false));
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  const link = whatsappLink(helloMessage);

  return (
    <AnimatePresence>
      {pastHero ? (
        <>
          <motion.a
            key="fab"
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="fab"
            aria-label="Escribir por WhatsApp"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            <span className="fab-pulse" aria-hidden="true" />
            <WhatsAppIcon size={28} />
            <span className="fab-tip">¿Hablamos?</span>
          </motion.a>

          <motion.div
            key="bar"
            className="mobile-bar"
            initial={{ y: "120%" }}
            animate={{ y: inCalculator ? "130%" : 0 }}
            inert={inCalculator}
            exit={{ y: "120%" }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <a href={business.phoneHref} className="btn btn--glass">
              <Phone size={18} /> Llamar
            </a>
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">
              <WhatsAppIcon size={18} /> WhatsApp
            </a>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
