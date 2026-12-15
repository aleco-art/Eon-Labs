// Datos del negocio y tarifas orientativas de la calculadora.
// Ajusta aquí los precios cuando Rofer confirme sus tarifas reales.

export const BUSINESS = {
  name: 'Rofer',
  fullName: 'Rofer Jardinería y Multiservicios',
  phone: '617 088 002',
  tel: '+34617088002',
  waNumber: '34617088002',
  city: 'Estepona',
  address: 'Calle Pinzón, 5 · 29680 Estepona (Málaga)',
  since: 2013,
  area: 'Estepona, Manilva, Casares, Marbella y Ronda',
  maps: 'https://www.google.com/maps/search/?api=1&query=Rofer+Jardineria+y+Multiservicios+Calle+Pinzon+5+Estepona',
}

// Frecuencias para trabajos de mantenimiento (visitas al mes y descuento por recurrencia)
export const FREQUENCIES = {
  once: { name: 'Una vez', visits: 1, factor: 1, recurring: false },
  biweekly: { name: 'Cada 15 días', visits: 2, factor: 0.95, recurring: true },
  weekly: { name: 'Semanal', visits: 4, factor: 0.9, recurring: true },
}

// kind: area (m²) · linear (metros) · units · tiers (por tamaño) · quote (a valorar)
export const SERVICES = [
  {
    id: 'jardin', group: 'Jardín', icon: 'Leaf', name: 'Mantenimiento de jardín',
    desc: 'Siega, recorte, limpieza de hojas, revisión del riego y abonado.',
    kind: 'area', unit: 'm²', qty: 150, rate: [0.35, 0.6], min: 50, freq: 'biweekly',
  },
  {
    id: 'siega', group: 'Jardín', icon: 'Sprout', name: 'Siega de césped',
    desc: 'Corte, perfilado de bordes y retirada de la hierba.',
    kind: 'area', unit: 'm²', qty: 100, rate: [0.18, 0.3], min: 35, freq: 'biweekly',
  },
  {
    id: 'limpieza', group: 'Jardín', icon: 'Trash2', name: 'Limpieza integral de jardín',
    desc: 'Puesta a punto de un jardín abandonado o antes de alquilar o vender.',
    kind: 'area', unit: 'm²', qty: 150, rate: [0.8, 1.5], min: 120, freq: 'once',
  },
  {
    id: 'plantacion', group: 'Jardín', icon: 'Flower2', name: 'Plantación y resiembra',
    desc: 'Árboles, arbustos, flor de temporada y recuperación de césped.',
    kind: 'area', unit: 'm²', qty: 30, rate: [2, 4], min: 90, freq: 'once',
  },
  {
    id: 'setos', group: 'Poda', icon: 'Scissors', name: 'Poda de setos',
    desc: 'Recorte y formación de setos, arbustos y trepadoras.',
    kind: 'linear', unit: 'm lineales', qty: 20, rate: [4, 8], min: 60, freq: 'once',
  },
  {
    id: 'arboles', group: 'Poda', icon: 'TreeDeciduous', name: 'Poda de árboles',
    desc: 'Poda de formación, aclareo y saneamiento de ramas.',
    kind: 'units', unit: 'árboles', qty: 2, rate: [45, 120], min: 60, freq: 'once',
  },
  {
    id: 'palmeras', group: 'Poda', icon: 'TreePalm', name: 'Poda de palmeras',
    desc: 'Limpieza de hojas secas y frutos, trabajando en altura.',
    kind: 'tiers', unit: 'palmeras', qty: 1,
    tiers: [
      { id: 's', name: 'Hasta 5 m', rate: [50, 80] },
      { id: 'm', name: '5 a 10 m', rate: [80, 130] },
      { id: 'l', name: 'Más de 10 m', rate: [130, 220] },
    ],
    tier: 'm', min: 50, freq: 'once',
  },
  {
    id: 'tala', group: 'Poda', icon: 'Axe', name: 'Tala de árboles',
    desc: 'Tala controlada por tramos y retirada de la madera.',
    kind: 'units', unit: 'árboles', qty: 1, rate: [180, 450], min: 180, freq: 'once',
  },
  {
    id: 'desbroce', group: 'Parcelas', icon: 'Shovel', name: 'Desbroce de parcelas',
    desc: 'Limpieza de maleza y pasto seco, también como prevención de incendios.',
    kind: 'area', unit: 'm²', qty: 500, rate: [0.35, 0.7], min: 120, freq: 'once',
  },
  {
    id: 'plagas', group: 'Parcelas', icon: 'Bug', name: 'Plagas y enfermedades',
    desc: 'Tratamientos contra picudo rojo, procesionaria, hongos y pulgón.',
    kind: 'units', unit: 'plantas o palmeras', qty: 2, rate: [30, 55], min: 60, freq: 'once',
  },
  {
    id: 'riego', group: 'Parcelas', icon: 'Droplets', name: 'Riego',
    desc: 'Instalación, reparación y programación de riego por goteo y aspersión.',
    kind: 'units', unit: 'zonas de riego', qty: 2, rate: [90, 160], min: 90, freq: 'once',
  },
  {
    id: 'piscina', group: 'Piscinas', icon: 'Waves', name: 'Mantenimiento de piscina',
    desc: 'Limpieza de fondo y paredes, filtro, control de cloro y pH.',
    kind: 'tiers', unit: null,
    tiers: [
      { id: 's', name: 'Pequeña (< 30 m²)', rate: [35, 50] },
      { id: 'm', name: 'Mediana (30–60 m²)', rate: [45, 65] },
      { id: 'l', name: 'Grande (> 60 m²)', rate: [60, 90] },
    ],
    tier: 'm', min: 35, freq: 'weekly',
  },
  {
    id: 'comunidad', group: 'Piscinas', icon: 'Building2', name: 'Comunidades y fincas',
    desc: 'Contrato de mantenimiento de zonas comunes: jardín, piscina y pequeñas reparaciones.',
    kind: 'quote', freq: 'biweekly',
  },
]

export const ZONES = [
  { id: 'estepona', name: 'Estepona', factor: 1 },
  { id: 'casares', name: 'Casares · Manilva', factor: 1.08 },
  { id: 'marbella', name: 'Marbella · San Pedro · Benahavís', factor: 1.12 },
  { id: 'ronda', name: 'Ronda', factor: 1.2 },
  { id: 'otra', name: 'Otra zona', factor: 1.15 },
]

export const WASTE = { name: 'Retirada de restos vegetales', factor: 0.12 }
