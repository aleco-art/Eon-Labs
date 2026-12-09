import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ArrowRight, Layers, MapPin, MessageCircle, Timer } from "lucide-react";
import { useEffect, useState, type PointerEvent } from "react";
import { business } from "../config/business";
import { projects } from "../data/projects";
import { estimate } from "../lib/estimate";
import { formatRange } from "../lib/format";
import { helloMessage, whatsappLink } from "../lib/whatsapp";
import { WhatsAppIcon } from "./Brand";

const words = ["vivienda", "baño", "cocina", "local", "oficina", "fachada"];

const heroPhotos = ["zona-descanso", "techo-discos", "acceso-acristalado"].map(
  (id) => projects.find((project) => project.id === id)!,
);

const sampleQuote = estimate({ workType: "bano", area: 5, quality: "estandar", extras: [], timing: "pronto" });

const features = [
  { icon: Timer, text: "Presupuesto orientativo en 1 minuto" },
  { icon: MessageCircle, text: "Trato directo por WhatsApp" },
  { icon: Layers, text: "Diseño, obra y gestión en un solo equipo" },
];

export function Hero() {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % words.length), 2200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 120, damping: 20 });
  const y = useSpring(pointerY, { stiffness: 120, damping: 20 });
  const backX = useTransform(x, (value) => value * -14);
  const backY = useTransform(y, (value) => value * -14);
  const frontX = useTransform(x, (value) => value * 22);
  const frontY = useTransform(y, (value) => value * 22);
  const rotateY = useTransform(x, (value) => value * 6);
  const rotateX = useTransform(y, (value) => value * -6);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const [main, second, third] = heroPhotos as [
    (typeof heroPhotos)[number],
    (typeof heroPhotos)[number],
    (typeof heroPhotos)[number],
  ];

  return (
    <section id="inicio" className="hero" onPointerMove={onPointerMove}>
      <div className="hero-bg" aria-hidden="true">
        <span className="blob blob--1" />
        <span className="blob blob--2" />
        <span className="blob blob--3" />
        <span className="hero-grid" />
      </div>

      <div className="container hero-inner">
        <div className="hero-copy">
          <motion.span
            className="pill"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="pill-dot" />
            {business.category} en {business.address.city}, {business.address.region}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
          >
            Reformamos tu{" "}
            <span className="word-rotator" aria-live="polite">
              <AnimatePresence initial={false}>
                <motion.span
                  key={words[index]}
                  className="gradient-text"
                  initial={{ y: "70%", opacity: 0, filter: "blur(8px)" }}
                  animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: "-70%", opacity: 0, filter: "blur(8px)" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  {words[index]}
                </motion.span>
              </AnimatePresence>
            </span>
            <br />
            de principio a fin.
          </motion.h1>

          <motion.p
            className="hero-lead"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
          >
            Diseño, obra y acabados con un solo equipo. Calcula un presupuesto orientativo en un minuto y envíalo por
            WhatsApp para cerrar la visita.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
          >
            <a href="#presupuesto" className="btn btn--accent btn--lg">
              Calcular presupuesto <ArrowRight size={18} />
            </a>
            <a
              href={whatsappLink(helloMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--glass btn--lg"
            >
              <WhatsAppIcon size={18} /> Escríbenos
            </a>
          </motion.div>

          <motion.ul
            className="hero-features"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.35 } } }}
          >
            {features.map(({ icon: Icon, text }) => (
              <motion.li key={text} variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}>
                <Icon size={16} aria-hidden="true" />
                {text}
              </motion.li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          className="hero-visual"
          style={{ rotateX, rotateY }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.figure className="hero-photo hero-photo--back" style={{ x: backX, y: backY }}>
            <img src={second.thumb} alt={second.title} width={second.width} height={second.height} />
          </motion.figure>
          <motion.figure className="hero-photo hero-photo--main">
            <img src={main.src} alt={main.title} width={main.width} height={main.height} fetchPriority="high" />
          </motion.figure>
          <motion.figure className="hero-photo hero-photo--front" style={{ x: frontX, y: frontY }}>
            <img src={third.thumb} alt={third.title} width={third.width} height={third.height} />
          </motion.figure>

          <motion.a
            href="#presupuesto"
            className="float-card float-card--quote"
            style={{ x: frontX, y: frontY }}
            animate={reduceMotion ? undefined : { translateY: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="float-label">Ejemplo · baño de 5 m²</span>
            <strong>{formatRange(sampleQuote.min, sampleQuote.max)}</strong>
            <span className="float-bar">
              <span />
            </span>
          </motion.a>

          <motion.span
            className="float-card float-card--chat"
            style={{ x: backX, y: backY }}
            animate={reduceMotion ? undefined : { translateY: [0, 8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
          >
            <span className="float-icon float-icon--wa">
              <WhatsAppIcon size={16} />
            </span>
            Tu presupuesto, directo a WhatsApp
          </motion.span>

          <motion.span
            className="float-card float-card--place"
            animate={reduceMotion ? undefined : { translateY: [0, -6, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
          >
            <MapPin size={16} aria-hidden="true" />
            {business.address.city} · {business.address.region}
          </motion.span>
        </motion.div>
      </div>
    </section>
  );
}
