import { business } from "../config/business";
import { extras, qualities, timings, workTypes } from "../config/pricing";
import type { Estimate, QuoteInput } from "./estimate";
import { formatRange } from "./format";

export function whatsappLink(text: string, number: string = business.whatsappNumber): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export interface Contact {
  name: string;
  town: string;
  notes: string;
}

export function quoteMessage(input: QuoteInput, result: Estimate, contact: Contact): string {
  const type = workTypes.find((entry) => entry.id === input.workType);
  const quality = qualities.find((entry) => entry.id === input.quality);
  const timing = timings.find((entry) => entry.id === input.timing);
  const chosenExtras = extras.filter((extra) => input.extras.includes(extra.id)).map((extra) => extra.label);

  const lines = [
    `Hola ${business.name} 👋 Quiero pedir presupuesto.`,
    "",
    `• Trabajo: ${type?.label ?? input.workType}`,
    `• Superficie: ${input.area} m²`,
    `• Calidad: ${quality?.label ?? input.quality}`,
    `• Extras: ${chosenExtras.length ? chosenExtras.join(", ") : "ninguno"}`,
    `• Plazo: ${timing?.label ?? input.timing}`,
    `• Estimación de la web: ${formatRange(result.min, result.max)} (sin IVA)`,
  ];

  const name = contact.name.trim();
  const town = contact.town.trim();
  const notes = contact.notes.trim();
  if (name || town || notes) lines.push("");
  if (name) lines.push(`Me llamo ${name}.`);
  if (town) lines.push(`La obra es en ${town}.`);
  if (notes) lines.push(`Detalles: ${notes}`);

  lines.push("", "¿Podemos concretar una visita para cerrar el presupuesto?");
  return lines.join("\n");
}

export const helloMessage = `Hola ${business.name} 👋 Os escribo desde vuestra web. Quería información sobre una reforma.`;
