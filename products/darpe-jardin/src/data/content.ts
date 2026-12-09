import type { ServiceId } from "./quote";

export interface Photo {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export const photos = {
  chalet: { src: "/images/jardin-piscina-chalet.webp", alt: "Jardín con palmeras y piscina en un chalet", caption: "Jardín y piscina en chalet", width: 800, height: 600 },
  piscina: { src: "/images/piscina-setos.webp", alt: "Piscina rodeada de setos altos y solería de barro", caption: "Piscina y setos perimetrales", width: 800, height: 600 },
  cesped: { src: "/images/cesped-parterre.webp", alt: "Césped recién cortado con parterre circular de cycas", caption: "Césped y parterre de cycas", width: 450, height: 600 },
  trepa: { src: "/images/poda-washingtonia-trepa.webp", alt: "Jardinero trepando una palmera washingtonia para podarla", caption: "Poda de washingtonia por trepa", width: 336, height: 600 },
  canaria: { src: "/images/palmera-canaria-perfilado.webp", alt: "Palmera canaria con el tronco perfilado en forma de piña", caption: "Palmera canaria con tronco perfilado", width: 450, height: 600 },
  tala: { src: "/images/tala-en-altura.webp", alt: "Jardinero en lo alto de un árbol realizando una tala controlada", caption: "Tala controlada en altura", width: 337, height: 600 },
  urbanizacion: { src: "/images/palmera-urbanizacion.webp", alt: "Palmera datilera en la zona común de una urbanización", caption: "Palmera en zona común", width: 450, height: 600 },
  depuradora: { src: "/images/prefiltro-depuradora.webp", alt: "Prefiltro de la depuradora de una piscina lleno de hojas", caption: "Limpieza de prefiltro de depuradora", width: 450, height: 600 },
} satisfies Record<string, Photo>;

export interface ServiceCard {
  id: ServiceId;
  title: string;
  text: string;
  points: string[];
  photo: Photo;
  focus?: string; // object-position de la foto dentro de la tarjeta
}

export const serviceCards: ServiceCard[] = [
  {
    id: "mantenimiento",
    title: "Mantenimiento de jardines",
    text: "Tu jardín cuidado todo el año, con visitas semanales, quincenales o mensuales.",
    points: ["Siega y cuidado del césped", "Recorte de setos y arbustos", "Limpieza y abonado"],
    photo: photos.cesped,
  },
  {
    id: "palmeras",
    title: "Poda de palmeras",
    text: "Poda por trepa de palmeras canarias, datileras y washingtonias, a cualquier altura.",
    points: ["Retirada de hojas secas y frutos", "Perfilado de tronco", "Trabajo seguro en altura"],
    photo: photos.trepa,
    focus: "50% 38%",
  },
  {
    id: "arboles",
    title: "Poda y tala de árboles",
    text: "Trabajos en altura con técnicas de trepa para árboles grandes o de difícil acceso.",
    points: ["Poda de saneamiento y formación", "Reducción de copa", "Tala controlada por tramos"],
    photo: photos.tala,
    focus: "50% 22%",
  },
  {
    id: "piscina",
    title: "Mantenimiento de piscinas",
    text: "Agua limpia y equipo en buen estado durante toda la temporada.",
    points: ["Limpieza de vaso y fondo", "Revisión de depuradora y prefiltro", "Puesta a punto de temporada"],
    photo: photos.piscina,
  },
  {
    id: "diseno",
    title: "Diseño y creación de jardines",
    text: "Diseñamos y ejecutamos tu jardín de principio a fin, adaptado al clima de Málaga.",
    points: ["Césped natural y xerojardinería", "Plantación y parterres", "Riego automático"],
    photo: photos.chalet,
  },
  {
    id: "otro",
    title: "Comunidades y urbanizaciones",
    text: "Cuidado de zonas verdes, palmeras y piscinas comunitarias con un plan a medida.",
    points: ["Zonas comunes y jardineras", "Palmeras de gran porte", "Planes de mantenimiento"],
    photo: photos.urbanizacion,
    focus: "50% 30%",
  },
];

export const gallery: Photo[] = [
  photos.chalet,
  photos.trepa,
  photos.cesped,
  photos.piscina,
  photos.canaria,
  photos.tala,
  photos.urbanizacion,
  photos.depuradora,
];

export const steps = [
  { title: "Calcula tu presupuesto", text: "Elige el servicio y obtén una estimación al momento, sin registrarte." },
  { title: "Envíalo por WhatsApp", text: "Tu solicitud llega directamente a Darpe Jardín. Puedes adjuntar fotos del jardín." },
  { title: "Precio cerrado", text: "Valoramos el trabajo, por fotos o en persona, y te confirmamos el precio final sin compromiso." },
  { title: "Manos a la obra", text: "Realizamos el trabajo en la fecha acordada y tu jardín queda listo para disfrutarlo." },
];

export const faqs = [
  {
    q: "¿El precio de la calculadora es definitivo?",
    a: "No. Es una estimación orientativa basada en trabajos habituales. Darpe Jardín te confirma el precio final después de valorar el trabajo, sin ningún compromiso.",
  },
  {
    q: "¿Puedo enviar fotos de mi jardín?",
    a: "Sí, y lo recomendamos. Al enviar la solicitud se abre WhatsApp con tu mensaje preparado: adjunta ahí las fotos y el presupuesto será más preciso.",
  },
  {
    q: "¿Hacéis mantenimiento periódico?",
    a: "Sí. Puedes elegir visitas semanales, quincenales o mensuales tanto para el jardín como para la piscina.",
  },
  {
    q: "¿En qué zona trabajáis?",
    a: "Estamos en Alhaurín de la Torre (Málaga). Si tu jardín está en otra localidad, indícala en el formulario y te confirmamos disponibilidad.",
  },
];
