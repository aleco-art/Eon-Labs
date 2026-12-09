import {
  ClipboardList,
  Grid3x3,
  Hammer,
  House,
  HousePlus,
  Layers,
  PaintRoller,
  PencilRuler,
  type LucideIcon,
} from "lucide-react";

export interface Service {
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
  /** Celdas que ocupa en la rejilla bento de escritorio. */
  size: "hero" | "wide" | "normal";
}

/** Servicios de su ficha de Google, más los techos acústicos que se ven en sus fotos. */
export const services: readonly Service[] = [
  {
    id: "reformas",
    title: "Reformas integrales",
    text: "De la demolición al último acabado, con un solo equipo y un plan de obra claro desde el primer día.",
    icon: House,
    size: "hero",
  },
  {
    id: "pladur",
    title: "Pladur y techos",
    text: "Tabiques, falsos techos, lamas y discos acústicos que cambian cómo se ve y cómo suena un espacio.",
    icon: Layers,
    size: "normal",
  },
  {
    id: "suelos",
    title: "Alicatado y suelos",
    text: "Colocación y sustitución de alicatado, porcelánico y suelos.",
    icon: Grid3x3,
    size: "normal",
  },
  {
    id: "diseno",
    title: "Diseño de interiores",
    text: "Diseñamos el espacio y la vivienda a medida antes de empezar la obra.",
    icon: PencilRuler,
    size: "normal",
  },
  {
    id: "obra-nueva",
    title: "Obra nueva y ampliaciones",
    text: "Viviendas a medida, viviendas de lujo, tiny houses y ampliaciones.",
    icon: HousePlus,
    size: "normal",
  },
  {
    id: "acabados",
    title: "Acabados interiores y exteriores",
    text: "Revestimientos, fachadas y remates que marcan la diferencia.",
    icon: PaintRoller,
    size: "normal",
  },
  {
    id: "demolicion",
    title: "Demolición",
    text: "Derribos interiores y retirada de escombros para empezar de cero.",
    icon: Hammer,
    size: "normal",
  },
  {
    id: "gestion",
    title: "Gestión de proyectos",
    text: "Coordinamos gremios, compras y plazos. Tú decides; nosotros nos ocupamos del resto.",
    icon: ClipboardList,
    size: "wide",
  },
];

export const marqueeItems = [
  "Reformas integrales",
  "Baños",
  "Cocinas",
  "Pladur",
  "Techos acústicos",
  "Alicatado",
  "Suelos",
  "Fachadas",
  "Diseño de interiores",
  "Viviendas a medida",
  "Viviendas de lujo",
  "Tiny houses",
  "Ampliaciones",
  "Demoliciones",
  "Locales y oficinas",
  "Gestión de obra",
] as const;
