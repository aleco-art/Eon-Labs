import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import {
  ArrowDown,
  Bath,
  Check,
  CookingPot,
  Grid3x3,
  House,
  HousePlus,
  LampCeiling,
  Layers,
  Minus,
  PaintRoller,
  Plus,
  Store,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import {
  extras,
  qualities,
  timings,
  workTypes,
  type ExtraId,
  type QualityId,
  type TimingId,
  type WorkTypeId,
} from "../config/pricing";
import { clampArea, estimate, type QuoteInput } from "../lib/estimate";
import { formatEuros } from "../lib/format";
import { quoteMessage, whatsappLink, type Contact } from "../lib/whatsapp";
import { WhatsAppIcon } from "./Brand";
import { Reveal, SectionHeading } from "./Reveal";

const typeIcons: Record<WorkTypeId, LucideIcon> = {
  integral: House,
  bano: Bath,
  cocina: CookingPot,
  pladur: Layers,
  techos: LampCeiling,
  suelos: Grid3x3,
  exterior: PaintRoller,
  local: Store,
  "obra-nueva": HousePlus,
};

function AnimatedEuros({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 140, damping: 24 });
  const text = useTransform(spring, (current) => formatEuros(current));
  useEffect(() => spring.set(value), [spring, value]);
  return <motion.span>{text}</motion.span>;
}

export function QuoteCalculator() {
  const [workType, setWorkType] = useState<WorkTypeId>("bano");
  const [area, setArea] = useState(5);
  const [quality, setQuality] = useState<QualityId>("estandar");
  const [chosenExtras, setChosenExtras] = useState<ExtraId[]>([]);
  const [timing, setTiming] = useState<TimingId>("pronto");
  const [contact, setContact] = useState<Contact>({ name: "", town: "", notes: "" });
  const ids = useId();

  const type = workTypes.find((entry) => entry.id === workType)!;
  // While typing, the field may hold a value outside the range; prices always use the clamped one.
  const safeArea = clampArea(workType, area);
  const input: QuoteInput = useMemo(
    () => ({ workType, area: safeArea, quality, extras: chosenExtras, timing }),
    [workType, safeArea, quality, chosenExtras, timing],
  );
  const result = useMemo(() => estimate(input), [input]);
  const link = whatsappLink(quoteMessage(input, result, contact));
  const fill = ((safeArea - type.area.min) / (type.area.max - type.area.min)) * 100;

  const chooseType = (id: WorkTypeId) => {
    setWorkType(id);
    setArea(workTypes.find((entry) => entry.id === id)!.area.default);
  };

  const toggleExtra = (id: ExtraId) =>
    setChosenExtras((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const nudge = (direction: 1 | -1) => setArea((value) => clampArea(workType, value + direction * type.area.step));

  return (
    <section id="presupuesto" className="section section--dark calc-section">
      <div className="calc-glow" aria-hidden="true" />
      <div className="container">
        <SectionHeading
          eyebrow="Calculadora de presupuesto"
          align="center"
          title={
            <>
              ¿Cuánto cuesta tu reforma? <span className="gradient-text">Descúbrelo en 60 segundos.</span>
            </>
          }
          text="Un precio orientativo al momento. Envíalo por WhatsApp y concretamos la visita para darte el presupuesto cerrado."
        />

        <Reveal className="calc">
          <div className="calc-form">
            <fieldset className="calc-step">
              <legend>
                <span className="calc-num">1</span> ¿Qué quieres hacer?
              </legend>
              <div className="type-grid">
                {workTypes.map((entry) => {
                  const Icon = typeIcons[entry.id];
                  const selected = entry.id === workType;
                  return (
                    <label key={entry.id} className={`type-card ${selected ? "is-selected" : ""}`}>
                      <input
                        type="radio"
                        name={`${ids}-type`}
                        value={entry.id}
                        checked={selected}
                        onChange={() => chooseType(entry.id)}
                      />
                      <Icon size={22} aria-hidden="true" />
                      <strong>{entry.label}</strong>
                      <span>{entry.hint}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="calc-step">
              <legend>
                <span className="calc-num">2</span> ¿Cuántos metros cuadrados?
              </legend>
              <div className="area">
                <button type="button" className="area-btn" onClick={() => nudge(-1)} aria-label="Menos metros">
                  <Minus size={18} />
                </button>
                <label className="area-value">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={type.area.min}
                    max={type.area.max}
                    step={type.area.step}
                    value={area}
                    onChange={(event) => setArea(Number(event.target.value) || 0)}
                    onBlur={() => setArea((value) => clampArea(workType, value))}
                    aria-label="Metros cuadrados"
                  />
                  <span>m²</span>
                </label>
                <button type="button" className="area-btn" onClick={() => nudge(1)} aria-label="Más metros">
                  <Plus size={18} />
                </button>
              </div>
              <input
                type="range"
                className="slider"
                min={type.area.min}
                max={type.area.max}
                step={type.area.step}
                value={safeArea}
                onChange={(event) => setArea(Number(event.target.value))}
                style={{ "--fill": `${Math.min(100, Math.max(0, fill))}%` } as CSSProperties}
                aria-label="Ajustar metros cuadrados"
              />
              <div className="slider-scale" aria-hidden="true">
                <span>{type.area.min} m²</span>
                <span>{type.area.max} m²</span>
              </div>
            </fieldset>

            <fieldset className="calc-step">
              <legend>
                <span className="calc-num">3</span> Calidad de acabados
              </legend>
              <div className="quality-grid">
                {qualities.map((entry) => (
                  <label key={entry.id} className={`quality-card ${entry.id === quality ? "is-selected" : ""}`}>
                    <input
                      type="radio"
                      name={`${ids}-quality`}
                      value={entry.id}
                      checked={entry.id === quality}
                      onChange={() => setQuality(entry.id)}
                    />
                    <strong>{entry.label}</strong>
                    <span>{entry.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="calc-step">
              <legend>
                <span className="calc-num">4</span> Extras
              </legend>
              <div className="chip-row">
                {extras.map((entry) => {
                  const on = chosenExtras.includes(entry.id);
                  return (
                    <label key={entry.id} className={`chip ${on ? "is-on" : ""}`}>
                      <input type="checkbox" checked={on} onChange={() => toggleExtra(entry.id)} />
                      <span className="chip-check" aria-hidden="true">
                        {on ? <Check size={14} /> : <Plus size={14} />}
                      </span>
                      <span>
                        {entry.label}
                        <small>{entry.hint}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="calc-step">
              <legend>
                <span className="calc-num">5</span> ¿Para cuándo?
              </legend>
              <div className="chip-row">
                {timings.map((entry) => (
                  <label key={entry.id} className={`chip chip--simple ${entry.id === timing ? "is-on" : ""}`}>
                    <input
                      type="radio"
                      name={`${ids}-timing`}
                      value={entry.id}
                      checked={entry.id === timing}
                      onChange={() => setTiming(entry.id)}
                    />
                    <span>
                      {entry.label}
                      {entry.surcharge ? <small>+{Math.round(entry.surcharge * 100)} %</small> : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <a href="#resultado" className="calc-sticky">
              <span>
                <small>Tu estimación</small>
                <strong>
                  {formatEuros(result.min)} – {formatEuros(result.max)}
                </strong>
              </span>
              <span className="calc-sticky-cta">
                Ver y enviar <ArrowDown size={16} />
              </span>
            </a>
          </div>

          <aside className="calc-result" aria-live="polite">
            <div className="result-card" id="resultado">
              <span className="result-label">Tu presupuesto orientativo</span>
              <p className="result-total">
                <AnimatedEuros value={result.min} />
                <span className="result-dash">–</span>
                <AnimatedEuros value={result.max} />
              </p>
              <span className="result-note">
                Sin IVA · ≈ {formatEuros(result.min / safeArea)} – {formatEuros(result.max / safeArea)} por m²
              </span>

              <ul className="result-lines">
                <AnimatePresence initial={false}>
                  {result.lines.map((line) => (
                    <motion.li
                      key={line.label.split(" · ")[0] ?? line.label}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <span>{line.label}</span>
                      <span>
                        {formatEuros(line.min)} – {formatEuros(line.max)}
                      </span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>

              <div className="result-contact">
                <label>
                  <span>Tu nombre</span>
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Opcional"
                    value={contact.name}
                    onChange={(event) => setContact({ ...contact, name: event.target.value })}
                  />
                </label>
                <label>
                  <span>Localidad de la obra</span>
                  <input
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Ayamonte, Isla Cristina…"
                    value={contact.town}
                    onChange={(event) => setContact({ ...contact, town: event.target.value })}
                  />
                </label>
                <label className="result-contact-wide">
                  <span>Detalles</span>
                  <textarea
                    rows={2}
                    placeholder="Cuéntanos lo que tengas en mente (opcional)"
                    value={contact.notes}
                    onChange={(event) => setContact({ ...contact, notes: event.target.value })}
                  />
                </label>
              </div>

              <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp btn--lg btn--block">
                <WhatsAppIcon size={20} /> Enviar por WhatsApp
              </a>
              <p className="result-fineprint">
                Se abre WhatsApp con el mensaje listo para enviar. Esta web no guarda tus datos. Estimación orientativa:
                el precio final se fija tras la visita.
              </p>
            </div>
          </aside>
        </Reveal>
      </div>
    </section>
  );
}
