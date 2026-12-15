/* ===================== CONFIGURACIÓN (editar aquí) ===================== */
export const BUSINESS = {
  name: 'Toldos Benalsol',
  waNumber: '34658284094',
  phone: '658 28 40 94',
  address: 'C. Almuñécar, 90',
  city: '29630 Benalmádena (Málaga)',
  hours: 'Lunes a viernes · 8:00 – 17:00',
  rating: 4.9,
  reviewCount: 92,
  reviewsUrl: 'https://www.google.com/maps/search/?api=1&query=Toldos+Benalsol&query_place_id=ChIJjzHd0kL9cg0RCHbuwXqgc1U',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Toldos+Benalsol+C.+Almu%C3%B1%C3%A9car+90+Benalm%C3%A1dena',
  mapEmbed: 'https://www.google.com/maps?q=Toldos+Benalsol,+C.+Almu%C3%B1%C3%A9car+90,+29630+Benalm%C3%A1dena&output=embed',
}

/* Reseñas automáticas de Google (opcional): define VITE_GOOGLE_MAPS_KEY y VITE_GOOGLE_PLACE_ID al compilar.
   La clave debe restringirse por referente HTTP al dominio de la web. */
export const GOOGLE = {
  apiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY || '',
  placeId: import.meta.env.VITE_GOOGLE_PLACE_ID || 'ChIJjzHd0kL9cg0RCHbuwXqgc1U', // Toldos Benalsol
}

/* Reseñas fijas: copia aquí las reseñas reales de Google Maps (texto literal, nombre tal como aparece).
   Se muestran si no hay clave de Google configurada. Ejemplo:
   { name: 'María G.', rating: 5, when: 'hace 2 meses', text: '…' }, */
export const REVIEWS = [
  { name: 'Cliente', rating: 5, text: 'Puntualidad y eficiencia y buena calidad de los productos instalados.' },
  { name: 'Cliente', rating: 5, text: 'Producto de calidad e increíble la atención postventa.' },
]

/* Precios orientativos en € IVA no incluido. [mín, máx] por m². */
export const PRODUCTS = [
  { id: 'brazos',    name: 'Toldo de brazos',      hint: 'Terrazas, patios y jardines', price: [140, 230] },
  { id: 'cofre',     name: 'Toldo cofre',          hint: 'Lona protegida al recogerse', price: [170, 280] },
  { id: 'palilleria',name: 'Palillería / pérgola', hint: 'Grandes superficies, todo el año', price: [240, 400] },
  { id: 'vertical',  name: 'Vertical / screen',    hint: 'Balcones, porches, cerramientos', price: [90, 170] },
  { id: 'lona',      name: 'Cambio de lona',       hint: 'Renueva tu toldo actual', price: [40, 90], noMotor: true },
]

export const FABRICS = [
  { id: 'std',     name: 'Acrílica',       hint: 'Lisos y rayas',        f: 1 },
  { id: 'premium', name: 'Acrílica premium', hint: 'Más vida al sol',    f: 1.2 },
  { id: 'screen',  name: 'Screen',         hint: 'Sombra con vistas',    f: 1.3 },
]

export const MOTORS = [
  { id: 'none',  name: 'Manual',         hint: 'Con manivela',      add: [0, 0] },
  { id: 'motor', name: 'Motor + mando',  hint: 'Un botón y listo',  add: [190, 280] },
  { id: 'smart', name: 'Motor + sensor', hint: 'Se recoge con viento', add: [320, 460] },
]

export const MIN_M2 = 4
export const INSTALL = { base: [70, 140], perM2: [8, 16] }
export const ZONES = [
  { id: 'benal', name: 'Benalmádena',  hint: 'Sin desplazamiento', add: [0, 0] },
  { id: 'costa', name: 'Costa cercana', hint: 'Torremolinos, Fuengirola, Mijas…', add: [20, 40] },
  { id: 'prov',  name: 'Resto de Málaga', hint: 'Consultar', add: [50, 100] },
]

/* Galería. cat: brazos | cofre | pergola | vertical | negocio */
export const CATS = [
  ['all', 'Todo'], ['brazos', 'Brazos'], ['cofre', 'Cofre'], ['pergola', 'Palillería y pérgolas'], ['vertical', 'Verticales'], ['negocio', 'Negocios'],
]
export const PROJECTS = [
  { f: 'p03.jpg', cat: 'brazos',  t: 'Terraza frente al mar', d: 'Toldo de brazos con lona a rayas' },
  { f: 'p01.jpg', cat: 'cofre',   t: 'Villa en Benalmádena',  d: 'Toldo cofre blanco sobre porche' },
  { f: 'p04.jpg', cat: 'negocio', t: 'Quiosco en el paseo',   d: 'Toldos con faldón rotulado' },
  { f: 'p02.jpg', cat: 'brazos',  t: 'Patio de casa',         d: 'Lona amarilla que cubre todo el patio' },
  { f: 'p05.jpg', cat: 'brazos',  t: 'Casa con piscina',      d: 'Toldo de brazos en azul mediterráneo' },
  { f: 'p10.jpg', cat: 'cofre',   t: 'Ático con cerramiento', d: 'Toldos cofre en terraza larga' },
  { f: 'p06.jpg', cat: 'brazos',  t: 'Terraza con vistas',    d: 'Toldos junto a cortina de cristal' },
  { f: 'p11.jpg', cat: 'pergola', t: 'Palillería en porche',  d: 'Lona plisada sobre estructura negra' },
  { f: 'p13.jpg', cat: 'cofre',   t: 'Vivienda moderna',      d: 'Toldos cofre en fachada acristalada' },
  { f: 'p12.jpg', cat: 'pergola', t: 'Terraza mirador',       d: 'Palillería blanca con lateral vertical' },
  { f: 'p08.jpg', cat: 'cofre',   t: 'Salón exterior',        d: 'Cofre antracita de gran salida' },
  { f: 'p14.jpg', cat: 'pergola', t: 'Pérgola independiente', d: 'Lona retráctil y cortinas screen' },
  { f: 'p07.jpg', cat: 'brazos',  t: 'Atardecer en terraza',  d: 'Toldo de brazos con faldón enrollable' },
  { f: 'p15.jpg', cat: 'vertical',t: 'Cerramiento de porche', d: 'Cortinas verticales screen' },
  { f: 'p09.jpg', cat: 'brazos',  t: 'Casa unifamiliar',      d: 'Toldos de brazos sobre ventanales' },
  { f: 'p16.jpg', cat: 'pergola', t: 'Porche acristalado',    d: 'Pérgola con techo de lona' },
]
