/* ===================== CONFIGURACIÓN (editar aquí) =====================
   Precios orientativos en € IVA no incluido. [mín, máx] por m² salvo indicación. */
export const BUSINESS = {
  name: 'Toldos Fernando Nieto',
  waNumber: '34660372650',
  phoneMobile: '660 372 650',
  phoneLandline: '954 864 918',
  address: 'Av. Virgen de Fátima, 112',
  city: '41710 Utrera (Sevilla)',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Toldos+Fernando+Nieto+Av.+Virgen+de+Fatima+112+Utrera',
}

export const PRODUCTS = [
  { id: 'brazos',   name: 'Toldo de brazos',        hint: 'Terrazas, jardines, locales', price: [140, 230], img: 'brazos.jpg' },
  { id: 'cofre',    name: 'Toldo cofre',            hint: 'Lona protegida cuando se recoge', price: [170, 280], img: 'brazos.jpg' },
  { id: 'vela',     name: 'Vela de sombra',         hint: 'Patios, colegios, piscinas', price: [55, 110], img: 'velas.jpg', noMotor: true },
  { id: 'pergola',  name: 'Pérgola con lona retráctil', hint: 'Sombra y lluvia todo el año', price: [260, 420], img: 'pergola.jpg' },
  { id: 'vertical', name: 'Toldo vertical / cortina', hint: 'Balcones, ventanas y cerramientos', price: [90, 170], img: 'vertical.jpg' },
  { id: 'lona',     name: 'Cambio o reparación de lona', hint: 'Mantén tu estructura', price: [40, 90], img: 'lona.jpg', noMotor: true },
]

export const FABRICS = [
  { id: 'std',     name: 'Acrílico estándar',    hint: 'Colores lisos y rayas', f: 1 },
  { id: 'premium', name: 'Acrílico premium',     hint: 'Más resistente al sol', f: 1.2 },
  { id: 'screen',  name: 'Screen / microperforada', hint: 'Sombra con visibilidad', f: 1.3 },
]

export const MOTORS = [
  { id: 'none',   name: 'Manual (manivela)',  hint: 'Sin extra',            add: [0, 0] },
  { id: 'motor',  name: 'Motor + mando',      hint: 'Un botón y listo',     add: [190, 280] },
  { id: 'smart',  name: 'Motor + sensor sol/viento', hint: 'Se recoge solo', add: [320, 460] },
]

export const MIN_M2 = 4            // superficie mínima facturable
export const INSTALL = { base: [70, 140], perM2: [8, 16], tall: [60, 120] } // montaje, por m² y recargo >3 m de altura
export const ZONES = [
  { id: 'utrera', name: 'Utrera y alrededores', hint: 'Sin desplazamiento', add: [0, 0] },
  { id: 'sevilla', name: 'Sevilla y área', hint: 'Desplazamiento', add: [25, 45] },
  { id: 'prov', name: 'Resto de provincia', hint: 'Desplazamiento', add: [60, 110] },
]

/* Calendario de disponibilidad. Días de la semana: 0=Dom … 6=Sáb. m = mañana, t = tarde. */
export const AVAILABILITY = {
  weekly: { 0: [], 1: ['m', 't'], 2: ['m', 't'], 3: ['m', 't'], 4: ['m', 't'], 5: ['m', 't'], 6: ['m'] },
  closedDates: ['2026-12-25', '2027-01-01', '2027-01-06'],   // festivos / vacaciones (AAAA-MM-DD)
  limitedDates: [],                                           // solo mañana
  busyDates: [],                                              // completos
  leadDays: 2,                                                // antelación mínima
  slots: { m: 'Mañana · 9:00–14:00', t: 'Tarde · 16:00–19:00' },
}
