import { AnimatePresence, motion } from "motion/react";
import { Check, RotateCcw, Star } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useId, useRef, useState } from "react";
import { business, googleReviewUrl } from "../config/business";
import { workTypes, type WorkTypeId } from "../config/pricing";
import { highlights, reviewDraft, type HighlightId } from "../lib/review";
import { GoogleIcon } from "./Brand";
import { Reveal } from "./Reveal";

const starLabels = ["", "Mala", "Mejorable", "Correcta", "Muy buena", "Excelente"];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function ReviewBooster() {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [workType, setWorkType] = useState<WorkTypeId | null>(null);
  const [chosen, setChosen] = useState<HighlightId[]>([]);
  const [customText, setCustomText] = useState<string | null>(null);
  const [copied, setCopied] = useState<"idle" | "ok" | "error">("idle");
  const [arrived, setArrived] = useState(false);
  const firstStar = useRef<HTMLInputElement>(null);
  const ids = useId();
  const reviewUrl = googleReviewUrl();

  const draft = stars ? reviewDraft({ stars, workType, highlights: chosen }) : "";
  const text = customText ?? draft;

  // Si el cliente llega con el enlace …/#resena (p. ej. enviado por WhatsApp al terminar la obra),
  // resaltamos la tarjeta y ponemos el foco en las estrellas.
  useEffect(() => {
    const check = () => {
      if (window.location.hash !== "#resena") return;
      setArrived(true);
      window.setTimeout(() => firstStar.current?.focus({ preventScroll: true }), 600);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  const toggleHighlight = (id: HighlightId) =>
    setChosen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const shown = hover || stars;

  return (
    <section id="resena" className="section section--light">
      <div className="container review">
        <Reveal className="review-copy">
          <span className="eyebrow">Opiniones</span>
          <h2>
            ¿Ya hemos trabajado juntos? <span className="muted">Cuéntalo en Google.</span>
          </h2>
          <p>
            Marca tus estrellas y lo que más te gustó. Te preparamos el texto, lo revisas, y al pulsar el botón se
            copia y se abre {business.name} en Google para que lo pegues.
          </p>
          <ol className="mini-steps">
            <li>
              <span>1</span> Valora
            </li>
            <li>
              <span>2</span> Elige qué destacarías
            </li>
            <li>
              <span>3</span> Pega y publica en Google
            </li>
          </ol>
          {business.rating ? (
            <div className="rating-badge">
              <GoogleIcon size={18} />
              <strong>{business.rating.value.toLocaleString("es-ES", { minimumFractionDigits: 1 })}</strong>
              <span className="rating-stars" aria-hidden="true">
                ★★★★★
              </span>
              <span>{business.rating.count} reseñas en Google</span>
            </div>
          ) : null}
          <div className="qr-card">
            <QRCodeSVG value={reviewUrl} size={92} bgColor="transparent" fgColor="#0b0d12" level="M" />
            <p>
              <strong>¿Mejor desde el móvil?</strong>
              Escanea el código y deja tu opinión desde allí.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1} className={`review-card ${arrived ? "review-card--arrived" : ""}`}>
          <fieldset className="stars" onMouseLeave={() => setHover(0)}>
            <legend>¿Qué tal fue tu experiencia?</legend>
            <div className="stars-row">
              {[1, 2, 3, 4, 5].map((value) => (
                <label
                  key={value}
                  className={`star ${value <= shown ? "is-on" : ""}`}
                  onMouseEnter={() => setHover(value)}
                >
                  <input
                    ref={value === 1 ? firstStar : undefined}
                    type="radio"
                    name={`${ids}-stars`}
                    value={value}
                    checked={stars === value}
                    onChange={() => {
                      setStars(value);
                      setCopied("idle");
                    }}
                    aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                  />
                  <motion.span whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>
                    <Star size={38} strokeWidth={1.6} />
                  </motion.span>
                </label>
              ))}
            </div>
            <span className="stars-caption">{shown ? starLabels[shown] : "Toca una estrella"}</span>
          </fieldset>

          <AnimatePresence initial={false}>
            {stars ? (
              <motion.div
                className="review-details"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="review-group">
                  <span className="review-group-label">¿Qué te hicimos? (opcional)</span>
                  <div className="chip-row chip-row--small">
                    {workTypes.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        aria-pressed={workType === entry.id}
                        className={`chip chip--simple ${workType === entry.id ? "is-on" : ""}`}
                        onClick={() => setWorkType((current) => (current === entry.id ? null : entry.id))}
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="review-group">
                  <span className="review-group-label">
                    {stars >= 4 ? "¿Qué destacarías?" : "¿Qué hicimos bien? (opcional)"}
                  </span>
                  <div className="chip-row chip-row--small">
                    {highlights.map((item) => {
                      const on = chosen.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={on}
                          className={`chip chip--simple ${on ? "is-on" : ""}`}
                          onClick={() => toggleHighlight(item.id)}
                        >
                          {on ? <Check size={14} aria-hidden="true" /> : null}
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="review-text">
                  <span className="review-group-label">
                    Tu reseña
                    {customText !== null ? (
                      <button type="button" className="link-button" onClick={() => setCustomText(null)}>
                        <RotateCcw size={13} /> Volver al texto sugerido
                      </button>
                    ) : null}
                  </span>
                  <textarea
                    rows={4}
                    value={text}
                    onChange={(event) => setCustomText(event.target.value)}
                  />
                  {stars <= 3 ? <small>Si quieres, cuéntanos también qué mejorarías.</small> : null}
                </label>

                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--dark btn--lg btn--block"
                  onClick={() => {
                    void copyText(text).then((ok) => setCopied(ok ? "ok" : "error"));
                  }}
                >
                  <GoogleIcon size={18} /> Copiar y abrir Google
                </a>

                <AnimatePresence>
                  {copied !== "idle" ? (
                    <motion.p
                      className={`review-toast review-toast--${copied}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="status"
                    >
                      {copied === "ok"
                        ? `Texto copiado. En Google, ${business.googlePlaceId ? "" : "pulsa «Escribir una reseña», "}marca tus ${stars} ${stars === 1 ? "estrella" : "estrellas"} y pega el texto.`
                        : "No se pudo copiar automáticamente: selecciona el texto y cópialo antes de pegarlo en Google."}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <p className="review-fineprint">
            La reseña la publicas tú, con tu cuenta de Google, y puedes cambiar el texto antes. Todas las opiniones son
            bienvenidas.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
