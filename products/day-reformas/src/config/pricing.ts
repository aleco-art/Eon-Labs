/**
 * Tabla de precios de la calculadora de presupuesto.
 *
 * Son precios de referencia del mercado de reformas en España (mano de obra y
 * materiales, sin IVA), no tarifas de Day Reformas. Ajústalos con sus precios
 * reales antes de publicar: la calculadora se recalcula sola.
 */

export type WorkTypeId =
  | "integral"
  | "bano"
  | "cocina"
  | "pladur"
  | "techos"
  | "suelos"
  | "exterior"
  | "local"
  | "obra-nueva";

export interface WorkType {
  id: WorkTypeId;
  label: string;
  hint: string;
  /** Cómo se nombra el trabajo dentro de una frase: "Nos hicieron …". */
  phrase: string;
  area: { min: number; max: number; step: number; default: number };
  /** Rango de precio por m² con calidad estándar. */
  pricePerM2: readonly [number, number];
}

export const workTypes: readonly WorkType[] = [
  {
    id: "integral",
    label: "Reforma integral",
    hint: "Vivienda completa",
    phrase: "una reforma integral",
    area: { min: 30, max: 250, step: 5, default: 80 },
    pricePerM2: [420, 720],
  },
  {
    id: "bano",
    label: "Baño",
    hint: "Completo, con sanitarios",
    phrase: "la reforma del baño",
    area: { min: 2, max: 15, step: 1, default: 5 },
    pricePerM2: [800, 1250],
  },
  {
    id: "cocina",
    label: "Cocina",
    hint: "Sin electrodomésticos",
    phrase: "la reforma de la cocina",
    area: { min: 4, max: 30, step: 1, default: 10 },
    pricePerM2: [600, 1050],
  },
  {
    id: "pladur",
    label: "Pladur y falsos techos",
    hint: "Tabiques, trasdosados y techos",
    phrase: "trabajos de pladur y falsos techos",
    area: { min: 5, max: 400, step: 5, default: 40 },
    pricePerM2: [32, 58],
  },
  {
    id: "techos",
    label: "Techos acústicos",
    hint: "Lamas, discos y paneles",
    phrase: "techos acústicos y decorativos",
    area: { min: 5, max: 400, step: 5, default: 50 },
    pricePerM2: [60, 120],
  },
  {
    id: "suelos",
    label: "Suelos y alicatado",
    hint: "Porcelánico, cerámica, laminado",
    phrase: "suelos y alicatado",
    area: { min: 5, max: 300, step: 5, default: 30 },
    pricePerM2: [45, 90],
  },
  {
    id: "exterior",
    label: "Fachadas y exteriores",
    hint: "Revestimientos y acabados",
    phrase: "la fachada y los exteriores",
    area: { min: 10, max: 400, step: 5, default: 60 },
    pricePerM2: [40, 95],
  },
  {
    id: "local",
    label: "Locales y oficinas",
    hint: "Adecuación completa",
    phrase: "la reforma de nuestro local",
    area: { min: 20, max: 800, step: 10, default: 120 },
    pricePerM2: [320, 620],
  },
  {
    id: "obra-nueva",
    label: "Obra nueva y ampliaciones",
    hint: "Viviendas y ampliaciones",
    phrase: "una obra nueva",
    area: { min: 15, max: 400, step: 5, default: 90 },
    pricePerM2: [1150, 1750],
  },
];

export type QualityId = "basica" | "estandar" | "premium";

export const qualities: readonly { id: QualityId; label: string; hint: string; factor: number }[] = [
  { id: "basica", label: "Básica", hint: "Materiales funcionales y duraderos", factor: 0.85 },
  { id: "estandar", label: "Estándar", hint: "Buen equilibrio entre calidad y precio", factor: 1 },
  { id: "premium", label: "Premium", hint: "Primeras marcas y acabados de diseño", factor: 1.4 },
];

export type ExtraId = "demolicion" | "diseno" | "gestion";

export type Extra =
  | { id: ExtraId; label: string; hint: string; kind: "perM2"; pricePerM2: readonly [number, number] }
  | { id: ExtraId; label: string; hint: string; kind: "percent"; percent: number };

export const extras: readonly Extra[] = [
  {
    id: "demolicion",
    label: "Demolición y escombros",
    hint: "Retirada de lo existente",
    kind: "perM2",
    pricePerM2: [18, 32],
  },
  { id: "diseno", label: "Diseño de interiores", hint: "Propuesta y planos", kind: "percent", percent: 0.08 },
  { id: "gestion", label: "Gestión integral", hint: "Un único interlocutor", kind: "percent", percent: 0.05 },
];

export type TimingId = "urgente" | "pronto" | "flexible";

export const timings: readonly { id: TimingId; label: string; surcharge: number }[] = [
  { id: "urgente", label: "Lo antes posible", surcharge: 0.1 },
  { id: "pronto", label: "En 1–3 meses", surcharge: 0 },
  { id: "flexible", label: "Sin prisa", surcharge: 0 },
];
