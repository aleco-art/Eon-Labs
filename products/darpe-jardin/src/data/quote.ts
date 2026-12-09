// Calculadora de presupuesto: servicios, campos y tarifas orientativas.
// Las tarifas son una referencia editable: ajústalas en PRICES y la
// calculadora se actualiza sola. El precio final siempre lo confirma
// Darpe Jardín tras valorar el trabajo.

export const PRICES = {
  maintenance: {
    visitBase: 25, // € por visita
    perSquareMeter: 0.09, // € por m² y visita
    hedgesFactor: 1.15, // recorte de setos incluido
    oneOffFactor: 1.8, // una limpieza puntual lleva más trabajo que una visita periódica
    visitsPerMonth: { semanal: 4.33, quincenal: 2.17, mensual: 1 },
    monthlyMinimum: 60,
    spread: 0.15,
  },
  palms: {
    perPalm: { baja: 45, media: 85, alta: 140 }, // por altura
    typeFactor: { canaria: 1, washingtonia: 0.8, otra: 1 },
    trunkProfilingFactor: 1.35,
    spread: 0.2,
  },
  trees: {
    perTree: { baja: 60, media: 140, alta: 280 },
    fellingFactor: 1.5,
    spread: 0.25,
  },
  pool: {
    monthly: { pequena: 70, mediana: 95, grande: 125 }, // visita semanal
    fortnightlyFactor: 0.6,
    tuneUp: { pequena: 90, mediana: 120, grande: 160 }, // puesta a punto puntual
    spread: 0.15,
  },
  design: {
    perSquareMeter: { cesped: 14, xerojardin: 30, completo: 50 },
    irrigationPerSquareMeter: 6,
    minimum: 300,
    spread: 0.25,
  },
  volumeDiscount: [
    { from: 6, factor: 0.85 },
    { from: 3, factor: 0.9 },
  ],
} as const;

export type ServiceId = "mantenimiento" | "palmeras" | "arboles" | "piscina" | "diseno" | "otro";

export type FieldValue = string | number | boolean;
export type Values = Record<string, FieldValue>;

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

export type Field =
  | { kind: "choice"; id: string; label: string; options: Option[] }
  | { kind: "range"; id: string; label: string; min: number; max: number; step: number; unit: string }
  | { kind: "count"; id: string; label: string; min: number; max: number; unit: string; unitPlural: string }
  | { kind: "toggle"; id: string; label: string; hint?: string }
  | { kind: "text"; id: string; label: string; placeholder: string };

export interface Estimate {
  min: number;
  max: number;
  recurring: boolean;
}

export interface ServiceQuote {
  id: ServiceId;
  title: string;
  short: string;
  fields: Field[];
  defaults: Values;
  estimate: (values: Values) => Estimate | null;
}

const HEIGHT_OPTIONS_PALM: Option[] = [
  { value: "baja", label: "Hasta 5 m" },
  { value: "media", label: "5 – 10 m" },
  { value: "alta", label: "Más de 10 m" },
];

const HEIGHT_OPTIONS_TREE: Option[] = [
  { value: "baja", label: "Hasta 4 m" },
  { value: "media", label: "4 – 8 m" },
  { value: "alta", label: "Más de 8 m" },
];

export function roundNice(value: number): number {
  const step = value < 500 ? 5 : value < 2000 ? 10 : 50;
  return Math.round(value / step) * step;
}

function range(center: number, spread: number, recurring: boolean): Estimate {
  return {
    min: roundNice(center * (1 - spread)),
    max: roundNice(center * (1 + spread)),
    recurring,
  };
}

function volumeFactor(count: number): number {
  const tier = PRICES.volumeDiscount.find((t) => count >= t.from);
  return tier ? tier.factor : 1;
}

function num(values: Values, key: string, fallback = 0): number {
  const v = values[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function str<T extends string>(values: Values, key: string, allowed: readonly T[], fallback: T): T {
  const v = values[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

const HEIGHTS = ["baja", "media", "alta"] as const;

export const SERVICES: ServiceQuote[] = [
  {
    id: "mantenimiento",
    title: "Mantenimiento de jardín",
    short: "Césped, setos, limpieza y cuidado periódico",
    fields: [
      { kind: "range", id: "superficie", label: "Superficie aproximada del jardín", min: 50, max: 3000, step: 10, unit: "m²" },
      {
        kind: "choice",
        id: "frecuencia",
        label: "¿Cada cuánto?",
        options: [
          { value: "semanal", label: "Semanal" },
          { value: "quincenal", label: "Quincenal" },
          { value: "mensual", label: "Mensual" },
          { value: "puntual", label: "Trabajo puntual" },
        ],
      },
      { kind: "toggle", id: "setos", label: "Incluir recorte de setos", hint: "Setos perimetrales o arbustos formados" },
    ],
    defaults: { superficie: 250, frecuencia: "quincenal", setos: false },
    estimate(values) {
      const p = PRICES.maintenance;
      const area = num(values, "superficie", 250);
      const frequency = str(values, "frecuencia", ["semanal", "quincenal", "mensual", "puntual"] as const, "quincenal");
      let perVisit = p.visitBase + area * p.perSquareMeter;
      if (values.setos === true) perVisit *= p.hedgesFactor;
      if (frequency === "puntual") return range(perVisit * p.oneOffFactor, p.spread, false);
      const monthly = Math.max(p.monthlyMinimum, perVisit * p.visitsPerMonth[frequency]);
      return range(monthly, p.spread, true);
    },
  },
  {
    id: "palmeras",
    title: "Poda de palmeras",
    short: "Poda por trepa, limpieza y perfilado de tronco",
    fields: [
      { kind: "count", id: "cantidad", label: "Número de palmeras", min: 1, max: 30, unit: "palmera", unitPlural: "palmeras" },
      { kind: "choice", id: "altura", label: "Altura aproximada", options: HEIGHT_OPTIONS_PALM },
      {
        kind: "choice",
        id: "tipo",
        label: "Tipo de palmera",
        options: [
          { value: "canaria", label: "Canaria o datilera" },
          { value: "washingtonia", label: "Washingtonia" },
          { value: "otra", label: "Otra / no lo sé" },
        ],
      },
      { kind: "toggle", id: "perfilado", label: "Perfilado y limpieza de tronco", hint: "Acabado tipo «piña» en el tronco" },
    ],
    defaults: { cantidad: 2, altura: "media", tipo: "canaria", perfilado: false },
    estimate(values) {
      const p = PRICES.palms;
      const count = Math.max(1, num(values, "cantidad", 1));
      const height = str(values, "altura", HEIGHTS, "media");
      const type = str(values, "tipo", ["canaria", "washingtonia", "otra"] as const, "canaria");
      let perPalm = p.perPalm[height] * p.typeFactor[type];
      if (values.perfilado === true) perPalm *= p.trunkProfilingFactor;
      return range(perPalm * count * volumeFactor(count), p.spread, false);
    },
  },
  {
    id: "arboles",
    title: "Poda o tala de árboles",
    short: "Trabajos en altura con técnicas de trepa",
    fields: [
      { kind: "choice", id: "trabajo", label: "¿Qué necesitas?", options: [
        { value: "poda", label: "Poda" },
        { value: "tala", label: "Tala" },
      ] },
      { kind: "count", id: "cantidad", label: "Número de árboles", min: 1, max: 30, unit: "árbol", unitPlural: "árboles" },
      { kind: "choice", id: "altura", label: "Altura aproximada", options: HEIGHT_OPTIONS_TREE },
    ],
    defaults: { trabajo: "poda", cantidad: 1, altura: "media" },
    estimate(values) {
      const p = PRICES.trees;
      const count = Math.max(1, num(values, "cantidad", 1));
      const height = str(values, "altura", HEIGHTS, "media");
      let perTree = p.perTree[height];
      if (values.trabajo === "tala") perTree *= p.fellingFactor;
      return range(perTree * count * volumeFactor(count), p.spread, false);
    },
  },
  {
    id: "piscina",
    title: "Mantenimiento de piscina",
    short: "Limpieza, depuradora y agua siempre a punto",
    fields: [
      {
        kind: "choice",
        id: "tamano",
        label: "Tamaño de la piscina",
        options: [
          { value: "pequena", label: "Pequeña", hint: "hasta 30 m²" },
          { value: "mediana", label: "Mediana", hint: "30 – 50 m²" },
          { value: "grande", label: "Grande", hint: "más de 50 m²" },
        ],
      },
      {
        kind: "choice",
        id: "plan",
        label: "Tipo de servicio",
        options: [
          { value: "semanal", label: "Visita semanal" },
          { value: "quincenal", label: "Visita quincenal" },
          { value: "puesta", label: "Puesta a punto", hint: "trabajo puntual" },
        ],
      },
    ],
    defaults: { tamano: "mediana", plan: "semanal" },
    estimate(values) {
      const p = PRICES.pool;
      const size = str(values, "tamano", ["pequena", "mediana", "grande"] as const, "mediana");
      const plan = str(values, "plan", ["semanal", "quincenal", "puesta"] as const, "semanal");
      if (plan === "puesta") return range(p.tuneUp[size], p.spread, false);
      const monthly = p.monthly[size] * (plan === "quincenal" ? p.fortnightlyFactor : 1);
      return range(monthly, p.spread, true);
    },
  },
  {
    id: "diseno",
    title: "Diseño y creación de jardín",
    short: "Proyecto, césped, plantación y riego",
    fields: [
      { kind: "range", id: "superficie", label: "Superficie a ajardinar", min: 20, max: 2000, step: 10, unit: "m²" },
      {
        kind: "choice",
        id: "estilo",
        label: "Tipo de jardín",
        options: [
          { value: "cesped", label: "Césped natural" },
          { value: "xerojardin", label: "Xerojardín", hint: "bajo consumo de agua" },
          { value: "completo", label: "Jardín completo", hint: "diseño, plantación y riego" },
        ],
      },
      { kind: "toggle", id: "riego", label: "Instalación de riego automático", hint: "Ya incluido en «Jardín completo»" },
    ],
    defaults: { superficie: 100, estilo: "cesped", riego: true },
    estimate(values) {
      const p = PRICES.design;
      const area = num(values, "superficie", 100);
      const style = str(values, "estilo", ["cesped", "xerojardin", "completo"] as const, "cesped");
      let perM2: number = p.perSquareMeter[style];
      if (values.riego === true && style !== "completo") perM2 += p.irrigationPerSquareMeter;
      return range(Math.max(p.minimum, area * perM2), p.spread, false);
    },
  },
  {
    id: "otro",
    title: "Otro trabajo",
    short: "Cuéntanos qué necesitas y te damos precio",
    fields: [
      { kind: "text", id: "descripcion", label: "Describe el trabajo", placeholder: "Ej.: desbroce de parcela, plantación de setos, revisión del riego…" },
    ],
    defaults: { descripcion: "" },
    estimate: () => null,
  },
];

export function getService(id: ServiceId): ServiceQuote {
  const service = SERVICES.find((s) => s.id === id);
  if (!service) throw new Error(`Servicio desconocido: ${id}`);
  return service;
}

const euro = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });

export function formatEuros(value: number): string {
  return `${euro.format(value)} €`;
}

export function formatEstimate(estimate: Estimate): string {
  const base = `${formatEuros(estimate.min)} – ${formatEuros(estimate.max)}`;
  return estimate.recurring ? `${base} al mes` : base;
}

// Líneas legibles con lo que el cliente ha elegido, para el resumen y WhatsApp.
export function describeValues(service: ServiceQuote, values: Values): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  for (const field of service.fields) {
    const v = values[field.id];
    switch (field.kind) {
      case "choice": {
        const option = field.options.find((o) => o.value === v);
        if (option) lines.push({ label: field.label, value: option.hint ? `${option.label} (${option.hint})` : option.label });
        break;
      }
      case "range":
        if (typeof v === "number") lines.push({ label: field.label, value: `${euro.format(v)} ${field.unit}` });
        break;
      case "count":
        if (typeof v === "number") lines.push({ label: field.label, value: `${v} ${v === 1 ? field.unit : field.unitPlural}` });
        break;
      case "toggle":
        if (v === true) lines.push({ label: field.label, value: "Sí" });
        break;
      case "text":
        if (typeof v === "string" && v.trim()) lines.push({ label: field.label, value: v.trim() });
        break;
    }
  }
  return lines;
}

export interface ContactDetails {
  name: string;
  location: string;
  property: string;
  timing: string;
  comments: string;
}

export const PROPERTY_OPTIONS = ["Chalet o casa", "Comunidad de vecinos", "Empresa o local", "Finca o parcela"] as const;
export const TIMING_OPTIONS = ["Lo antes posible", "En las próximas semanas", "Solo quiero informarme"] as const;

export function buildWhatsappMessage(
  businessName: string,
  service: ServiceQuote,
  values: Values,
  contact: ContactDetails,
): string {
  const estimate = service.estimate(values);
  const lines = [
    `Hola ${businessName}, quiero pedir presupuesto desde la web.`,
    "",
    `*Servicio:* ${service.title}`,
    ...describeValues(service, values).map((l) => `• ${l.label}: ${l.value}`),
  ];
  if (estimate) lines.push(`• Estimación de la web: ${formatEstimate(estimate)}`);
  lines.push("", `*Nombre:* ${contact.name.trim()}`);
  if (contact.location.trim()) lines.push(`*Zona:* ${contact.location.trim()}`);
  if (contact.property) lines.push(`*Inmueble:* ${contact.property}`);
  if (contact.timing) lines.push(`*Cuándo:* ${contact.timing}`);
  if (contact.comments.trim()) lines.push(`*Comentarios:* ${contact.comments.trim()}`);
  return lines.join("\n");
}
