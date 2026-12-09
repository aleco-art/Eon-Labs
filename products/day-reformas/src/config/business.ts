/**
 * Datos públicos del negocio, tomados de su ficha de Google.
 * Todo lo que se ve en la web sale de aquí: cámbialo en este archivo.
 */
export const business = {
  name: "Day Reformas",
  category: "Reformas y construcción",
  phoneDisplay: "634 72 25 42",
  phoneHref: "tel:+34634722542",
  /** Número en formato internacional sin "+" ni espacios, como lo pide wa.me. */
  whatsappNumber: "34634722542",
  address: {
    street: "C. La Madrugá",
    postalCode: "21400",
    city: "Ayamonte",
    region: "Huelva",
  },
  /** La ficha solo mostraba "Cierra a las 17:00"; completa los días cuando los confirmes. */
  hours: "Atención hasta las 17:00",
  /** Enlace que abre su ficha de Google. */
  googleProfileUrl: "https://share.google/3gdRgZCMzUnuTiFQS",
  /**
   * Con el Place ID, el botón de reseña abre directamente la ventana de valorar.
   * Se obtiene en https://developers.google.com/maps/documentation/places/web-service/place-id
   * Vacío: el botón abre la ficha de Google, donde está "Escribir una reseña".
   */
  googlePlaceId: "",
  /** Valoración media y número de reseñas. Déjalo en null hasta tener los datos reales. */
  rating: null as null | { value: number; count: number },
  facebookUrl: "",
} as const;

export const addressLine = `${business.address.street}, ${business.address.postalCode} ${business.address.city}, ${business.address.region}`;

export function googleReviewUrl(placeId: string = business.googlePlaceId): string {
  const id = placeId.trim();
  return id
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(id)}`
    : business.googleProfileUrl;
}

export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${business.name}, ${addressLine}`,
)}`;

export const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(addressLine)}&output=embed`;
