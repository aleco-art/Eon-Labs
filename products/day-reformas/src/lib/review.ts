import { business } from "../config/business";
import { workTypes, type WorkTypeId } from "../config/pricing";
import { joinList } from "./format";

export const highlights = [
  { id: "puntualidad", label: "Puntualidad", phrase: "la puntualidad" },
  { id: "limpieza", label: "Limpieza en la obra", phrase: "la limpieza en la obra" },
  { id: "acabados", label: "Calidad de acabados", phrase: "la calidad de los acabados" },
  { id: "plazo", label: "Cumplieron el plazo", phrase: "que cumplieron el plazo" },
  { id: "precio", label: "Buen precio", phrase: "el precio" },
  { id: "trato", label: "Buen trato", phrase: "el trato" },
  { id: "diseno", label: "Asesoramiento", phrase: "el asesoramiento" },
  { id: "comunicacion", label: "Comunicación", phrase: "la comunicación durante la obra" },
] as const;

export type HighlightId = (typeof highlights)[number]["id"];

const openers: Record<number, string> = {
  5: `Experiencia excelente con ${business.name}.`,
  4: `Muy buena experiencia con ${business.name}.`,
  3: `Experiencia correcta con ${business.name}.`,
  2: `Experiencia mejorable con ${business.name}.`,
  1: `Mala experiencia con ${business.name}.`,
};

export interface ReviewInput {
  stars: number;
  workType: WorkTypeId | null;
  highlights: readonly HighlightId[];
}

/**
 * Redacta un borrador de reseña a partir de lo que marca el cliente.
 * Sirve igual para cualquier puntuación: todas las opiniones van a Google.
 */
export function reviewDraft(input: ReviewInput): string {
  const stars = Math.min(5, Math.max(1, Math.round(input.stars)));
  const parts = [openers[stars]];

  const type = workTypes.find((entry) => entry.id === input.workType);
  if (type) parts.push(`Nos hicieron ${type.phrase}.`);

  const chosen = highlights.filter((item) => input.highlights.includes(item.id)).map((item) => item.phrase);
  if (chosen.length) parts.push(`${stars >= 4 ? "Destaco" : "Lo positivo:"} ${joinList(chosen)}.`);

  if (stars === 5) parts.push("¡Totalmente recomendables!");
  else if (stars === 4) parts.push("Los recomiendo.");

  return parts.join(" ");
}
