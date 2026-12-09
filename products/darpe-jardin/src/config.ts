// Datos del negocio. Cambia aquí cualquier dato y se actualiza toda la web.
export const business = {
  name: "Darpe Jardín",
  tagline: "Jardinería y piscinas",
  foundedYear: 2007,
  phoneDisplay: "656 95 24 78",
  phoneE164: "+34656952478",
  whatsappNumber: "34656952478",
  street: "Calle Dr. Fleming, 33",
  postalCode: "29130",
  city: "Alhaurín de la Torre",
  province: "Málaga",
} as const;

export const phoneHref = `tel:${business.phoneE164}`;

export const fullAddress = `${business.street}, ${business.postalCode} ${business.city} (${business.province})`;

export const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${business.street}, ${business.postalCode} ${business.city}, ${business.province}`,
)}`;

export const mapsEmbedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
  `${business.street}, ${business.postalCode} ${business.city}, ${business.province}`,
)}&z=15&output=embed`;

export function whatsappHref(message?: string): string {
  const base = `https://wa.me/${business.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const defaultWhatsappMessage = `Hola ${business.name}, os escribo desde la web y me gustaría pedir información.`;

export function yearsOfExperience(now: Date = new Date()): number {
  return now.getFullYear() - business.foundedYear;
}
