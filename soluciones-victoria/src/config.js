/* ===================== CONFIGURACIÓN (editar aquí) =====================
   Precios orientativos en € IVA no incluido. [mín, máx] por unidad. */
export const BUSINESS = {
  name: 'Soluciones Victoria',
  waNumber: '34600456926',
  phone: '600 45 69 26',
  address: 'Av. Villa de Madrid',
  city: '29700 Vélez-Málaga (Málaga)',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Soluciones+Victoria+Av.+Villa+de+Madrid+Velez-Malaga',
  googleSearchUrl: 'https://www.google.com/search?q=soluciones+victoria+v%C3%A9lez-m%C3%A1laga',
}

/* Reseñas automáticas de Google (Maps JavaScript API + Places API "New").
   Rellena la clave y el Place ID (o define las variables VITE_GOOGLE_MAPS_KEY y VITE_GOOGLE_PLACE_ID al compilar).
   La clave debe restringirse por referente HTTP al dominio de la web. */
export const GOOGLE = {
  apiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY || '',
  placeId: import.meta.env.VITE_GOOGLE_PLACE_ID || '',
}

export const PRODUCTS = [
  { id: 'averia',   name: 'Avería o urgencia',          hint: 'Diagnóstico y reparación',  price: [60, 150] },
  { id: 'puntos',   name: 'Puntos de luz y enchufes',   hint: 'Nuevos o a sustituir',      price: [35, 70], unit: 'puntos' },
  { id: 'cuadro',   name: 'Cuadro eléctrico',           hint: 'Renovación con protecciones', price: [350, 800] },
  { id: 'led',      name: 'Iluminación LED / focos',    hint: 'Por punto de luz',          price: [30, 60], unit: 'focos' },
  { id: 'boletin',  name: 'Boletín / certificado',      hint: 'Certificado de instalación', price: [90, 180] },
  { id: 'tierra',   name: 'Toma de tierra y diferencial', hint: 'Seguridad de la vivienda', price: [80, 200] },
  { id: 'recarga',  name: 'Punto de recarga de coche eléctrico', hint: 'Instalación completa', price: [700, 1400] },
  { id: 'reforma',  name: 'Instalación completa en reforma', hint: 'Por m² de vivienda',    price: [35, 70], unit: 'm²' },
]

export const URGENCY = [
  { id: 'n', name: 'Sin prisa', hint: 'Esta semana', f: 1 },
  { id: 'p', name: '24–48 h', hint: 'Prioridad', f: 1.15 },
  { id: 'u', name: 'Urgente', hint: 'Hoy mismo', f: 1.35 },
]
export const ZONES = [
  { id: 'velez', name: 'Vélez-Málaga y Axarquía', hint: 'Sin desplazamiento', add: [0, 0] },
  { id: 'malaga', name: 'Málaga capital y área', hint: 'Desplazamiento', add: [25, 45] },
  { id: 'prov', name: 'Resto de la provincia', hint: 'Desplazamiento', add: [60, 110] },
]
export const WEEKEND = 1.25
export const MIN_VISIT = [50, 80]

/* Calendario de disponibilidad. Días: 0=Dom … 6=Sáb. m = mañana, t = tarde. */
export const AVAILABILITY = {
  weekly: { 0: [], 1: ['m', 't'], 2: ['m', 't'], 3: ['m', 't'], 4: ['m', 't'], 5: ['m', 't'], 6: ['m'] },
  closedDates: ['2026-12-25', '2027-01-01', '2027-01-06'],
  limitedDates: [],
  busyDates: [],
  leadDays: 1,
  slots: { m: 'Mañana · 9:00–14:00', t: 'Tarde · 16:00–19:00' },
}
