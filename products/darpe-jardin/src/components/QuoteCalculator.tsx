import { useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, CircleCheck, Phone, ShieldCheck } from "lucide-react";
import { business, phoneHref, whatsappHref } from "../config";
import {
  PROPERTY_OPTIONS,
  SERVICES,
  TIMING_OPTIONS,
  buildWhatsappMessage,
  describeValues,
  formatEstimate,
  formatEuros,
  getService,
  type ContactDetails,
  type Estimate,
  type Field,
  type FieldValue,
  type ServiceId,
  type Values,
} from "../data/quote";
import { AnimatedNumber } from "./AnimatedNumber";
import { WhatsAppIcon, serviceIcons } from "./icons";
import { SectionHeading } from "./SectionHeading";

const STEPS = ["Servicio", "Detalles", "Tus datos"] as const;

export interface QuotePreset {
  id: ServiceId;
  nonce: number;
}

const emptyContact: ContactDetails = { name: "", location: "", property: "", timing: "", comments: "" };

export function QuoteCalculator({ preset }: { preset: QuotePreset | null }) {
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<ServiceId | null>(null);
  const [values, setValues] = useState<Values>({});
  const [contact, setContact] = useState<ContactDetails>(emptyContact);
  const [nameError, setNameError] = useState(false);
  const [sentHref, setSentHref] = useState<string | null>(null);
  const [lastNonce, setLastNonce] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const service = serviceId ? getService(serviceId) : null;
  const estimate = useMemo(() => (service ? service.estimate(values) : null), [service, values]);

  function chooseService(id: ServiceId) {
    setServiceId(id);
    setValues({ ...getService(id).defaults });
    setSentHref(null);
    goTo(1);
  }

  // Un botón «Calcular presupuesto» de otra sección preselecciona el servicio.
  if (preset && preset.nonce !== lastNonce) {
    setLastNonce(preset.nonce);
    setServiceId(preset.id);
    setValues({ ...getService(preset.id).defaults });
    setSentHref(null);
    setStep(1);
  }

  function goTo(next: number) {
    setStep(next);
    // En móvil, vuelve al principio del panel al cambiar de paso.
    const top = panelRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setValue(id: string, value: FieldValue) {
    setValues((prev) => ({ ...prev, [id]: value }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!service) return;
    if (!contact.name.trim()) {
      setNameError(true);
      document.getElementById("quote-name")?.focus();
      return;
    }
    const href = whatsappHref(buildWhatsappMessage(business.name, service, values, contact));
    setSentHref(href);
    window.open(href, "_blank", "noopener,noreferrer");
  }

  function restart() {
    setStep(0);
    setServiceId(null);
    setValues({});
    setContact(emptyContact);
    setSentHref(null);
  }

  return (
    <section className="section section--quote" id="presupuesto" aria-labelledby="presupuesto-title">
      <div className="container">
        <SectionHeading
          id="presupuesto-title"
          eyebrow="Calculadora de presupuesto"
          title="Calcula tu presupuesto y envíalo por WhatsApp"
          lead="Tres pasos, menos de un minuto. Verás una estimación al instante y tu solicitud llegará directamente a Darpe Jardín."
        />

        <div className="quote" ref={panelRef}>
          <div className="quote__main">
            <ol className="stepper" aria-label="Pasos">
              {STEPS.map((label, i) => {
                const state = i < step ? "done" : i === step ? "current" : "todo";
                const reachable = i < step || (i === 1 && serviceId !== null) || (i === 2 && serviceId !== null && step >= 1);
                return (
                  <li key={label} className={`stepper__item stepper__item--${state}`}>
                    <button
                      type="button"
                      onClick={() => reachable && goTo(i)}
                      disabled={!reachable}
                      aria-current={state === "current" ? "step" : undefined}
                    >
                      <span className="stepper__dot">{state === "done" ? <Check size={14} /> : i + 1}</span>
                      <span className="stepper__label">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {step === 0 && (
              <div className="quote__step" key="step-0">
                <h3 className="quote__title">¿Qué necesitas?</h3>
                <div className="service-picker" role="list">
                  {SERVICES.map((s) => {
                    const Icon = serviceIcons[s.id];
                    const selected = s.id === serviceId;
                    return (
                      <button
                        type="button"
                        role="listitem"
                        key={s.id}
                        className={`service-option${selected ? " is-selected" : ""}`}
                        onClick={() => chooseService(s.id)}
                        aria-pressed={selected}
                      >
                        <span className="service-option__icon">
                          <Icon size={24} aria-hidden="true" />
                        </span>
                        <span className="service-option__text">
                          <strong>{s.title}</strong>
                          <small>{s.short}</small>
                        </span>
                        <ArrowRight className="service-option__arrow" size={18} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 1 && service && (
              <div className="quote__step" key={`step-1-${service.id}`}>
                <h3 className="quote__title">{service.title}: cuéntanos un poco más</h3>
                <div className="fields">
                  {service.fields.map((field) => (
                    <FieldControl key={field.id} field={field} value={values[field.id]} onChange={(v) => setValue(field.id, v)} />
                  ))}
                </div>
                <MiniEstimate estimate={estimate} />
                <div className="quote__nav">
                  <button type="button" className="btn btn--text" onClick={() => goTo(0)}>
                    <ArrowLeft size={18} aria-hidden="true" />
                    Cambiar servicio
                  </button>
                  <button type="button" className="btn btn--primary" onClick={() => goTo(2)}>
                    Siguiente: tus datos
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && service && (
              <form className="quote__step" key="step-2" onSubmit={submit} noValidate>
                <h3 className="quote__title">¿A quién enviamos el presupuesto?</h3>
                <div className="fields fields--two">
                  <label className="field">
                    <span className="field__label">
                      Nombre <span aria-hidden="true">*</span>
                    </span>
                    <input
                      id="quote-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Tu nombre"
                      value={contact.name}
                      aria-invalid={nameError}
                      aria-describedby={nameError ? "quote-name-error" : undefined}
                      required
                      onChange={(e) => {
                        setContact({ ...contact, name: e.target.value });
                        if (e.target.value.trim()) setNameError(false);
                      }}
                    />
                    {nameError && (
                      <span className="field__error" id="quote-name-error">
                        Escribe tu nombre para poder dirigirnos a ti.
                      </span>
                    )}
                  </label>
                  <label className="field">
                    <span className="field__label">Localidad o urbanización</span>
                    <input
                      type="text"
                      autoComplete="address-level2"
                      placeholder={`Ej.: ${business.city}`}
                      value={contact.location}
                      onChange={(e) => setContact({ ...contact, location: e.target.value })}
                    />
                  </label>
                </div>
                <ChipGroup
                  label="Tipo de inmueble"
                  options={PROPERTY_OPTIONS}
                  value={contact.property}
                  onChange={(property) => setContact({ ...contact, property })}
                />
                <ChipGroup
                  label="¿Para cuándo?"
                  options={TIMING_OPTIONS}
                  value={contact.timing}
                  onChange={(timing) => setContact({ ...contact, timing })}
                />
                <label className="field">
                  <span className="field__label">Comentarios (opcional)</span>
                  <textarea
                    rows={3}
                    placeholder="Accesos, horarios, cualquier detalle que debamos saber…"
                    value={contact.comments}
                    onChange={(e) => setContact({ ...contact, comments: e.target.value })}
                  />
                </label>

                <p className="quote__privacy">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Esta web no guarda tus datos: el mensaje se abre en tu WhatsApp y tú decides cuándo enviarlo.
                </p>

                <div className="quote__nav">
                  <button type="button" className="btn btn--text" onClick={() => goTo(1)}>
                    <ArrowLeft size={18} aria-hidden="true" />
                    Atrás
                  </button>
                  <button type="submit" className="btn btn--whatsapp btn--lg">
                    <WhatsAppIcon width={20} height={20} />
                    Enviar por WhatsApp
                  </button>
                </div>

                {sentHref && (
                  <div className="quote__sent" role="status">
                    <CircleCheck size={22} aria-hidden="true" />
                    <div>
                      <strong>¡Listo! Hemos preparado tu mensaje en WhatsApp.</strong>
                      <p>
                        Si no se ha abierto, <a href={sentHref} target="_blank" rel="noopener noreferrer">pulsa aquí</a> o
                        llámanos al <a href={phoneHref}>{business.phoneDisplay}</a>.{" "}
                        <button type="button" className="link-inline" onClick={restart}>
                          Calcular otro servicio
                        </button>
                      </p>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>

          <aside className="quote__summary" aria-live="polite">
            <p className="quote__summary-label">Tu estimación</p>
            {service ? (
              <>
                <p className="quote__summary-service">{service.title}</p>
                {estimate ? (
                  <p className="quote__price">
                    <span className="quote__price-range">
                      <AnimatedNumber value={estimate.min} format={formatEuros} />
                      <span className="quote__price-sep"> – </span>
                      <AnimatedNumber value={estimate.max} format={formatEuros} />
                    </span>
                    <span className="quote__price-unit">{estimate.recurring ? "al mes" : "trabajo completo"}</span>
                  </p>
                ) : (
                  <p className="quote__price">
                    <span className="quote__price-range quote__price-range--custom">Precio a medida</span>
                    <span className="quote__price-unit">Te lo damos por WhatsApp</span>
                  </p>
                )}
                <dl className="quote__details">
                  {describeValues(service, values).map((line) => (
                    <div key={line.label}>
                      <dt>{line.label}</dt>
                      <dd>{line.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <p className="quote__placeholder">Elige un servicio para ver al momento una estimación de precio.</p>
            )}
            <ul className="quote__assurances">
              <li>
                <Check size={16} aria-hidden="true" /> Sin compromiso
              </li>
              <li>
                <Camera size={16} aria-hidden="true" /> Puedes adjuntar fotos en WhatsApp
              </li>
              <li>
                <Phone size={16} aria-hidden="true" /> ¿Prefieres llamar? <a href={phoneHref}>{business.phoneDisplay}</a>
              </li>
            </ul>
            <p className="quote__disclaimer">
              Precio orientativo. {business.name} confirma el presupuesto final tras valorar el trabajo.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}

// Resumen compacto del precio para móvil, donde el panel lateral queda debajo.
function MiniEstimate({ estimate }: { estimate: Estimate | null }) {
  return (
    <p className="quote__mini" aria-hidden="true">
      <span>Estimación</span>
      <strong>{estimate ? formatEstimate(estimate) : "Precio a medida"}</strong>
    </p>
  );
}

function FieldControl({ field, value, onChange }: { field: Field; value: FieldValue | undefined; onChange: (v: FieldValue) => void }) {
  const id = useId();
  switch (field.kind) {
    case "choice":
      return (
        <fieldset className="field">
          <legend className="field__label">{field.label}</legend>
          <div className="segmented">
            {field.options.map((o) => (
              <label key={o.value} className={`segmented__option${value === o.value ? " is-selected" : ""}`}>
                <input type="radio" name={id} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
                <span>{o.label}</span>
                {o.hint ? <small>{o.hint}</small> : null}
              </label>
            ))}
          </div>
        </fieldset>
      );
    case "range": {
      const n = typeof value === "number" ? value : field.min;
      const pct = ((n - field.min) / (field.max - field.min)) * 100;
      return (
        <div className="field">
          <div className="field__row">
            <label className="field__label" htmlFor={id}>
              {field.label}
            </label>
            <span className="field__number">
              <input
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                step={field.step}
                value={n}
                aria-label={`${field.label} en ${field.unit}`}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (Number.isFinite(next)) onChange(Math.min(field.max, Math.max(0, next)));
                }}
                onBlur={() => onChange(Math.min(field.max, Math.max(field.min, n)))}
              />
              {field.unit}
            </span>
          </div>
          <input
            id={id}
            className="range"
            type="range"
            min={field.min}
            max={field.max}
            step={field.step}
            value={Math.min(field.max, Math.max(field.min, n))}
            style={{ "--pct": `${Math.min(100, Math.max(0, pct))}%` } as CSSProperties}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <div className="range__scale" aria-hidden="true">
            <span>
              {field.min} {field.unit}
            </span>
            <span>
              {field.max.toLocaleString("es-ES")} {field.unit}
            </span>
          </div>
        </div>
      );
    }
    case "count": {
      const n = typeof value === "number" ? value : field.min;
      return (
        <div className="field">
          <span className="field__label" id={`${id}-label`}>
            {field.label}
          </span>
          <div className="counter" role="group" aria-labelledby={`${id}-label`}>
            <button type="button" onClick={() => onChange(Math.max(field.min, n - 1))} disabled={n <= field.min} aria-label="Quitar uno">
              −
            </button>
            <output aria-live="polite">
              {n} <small>{n === 1 ? field.unit : field.unitPlural}</small>
            </output>
            <button type="button" onClick={() => onChange(Math.min(field.max, n + 1))} disabled={n >= field.max} aria-label="Añadir uno">
              +
            </button>
          </div>
        </div>
      );
    }
    case "toggle":
      return (
        <label className="toggle">
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          <span className="toggle__track" aria-hidden="true">
            <span className="toggle__thumb" />
          </span>
          <span className="toggle__text">
            <strong>{field.label}</strong>
            {field.hint ? <small>{field.hint}</small> : null}
          </span>
        </label>
      );
    case "text":
      return (
        <label className="field">
          <span className="field__label">{field.label}</span>
          <textarea
            rows={4}
            placeholder={field.placeholder}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      );
  }
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const name = useId();
  return (
    <fieldset className="field">
      <legend className="field__label">{label}</legend>
      <div className="chips">
        {options.map((o) => (
          <label key={o} className={`chip${value === o ? " is-selected" : ""}`}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
