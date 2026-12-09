import accesoAcristalado from "../assets/proyectos/acceso-acristalado.webp";
import accesoAcristaladoThumb from "../assets/proyectos/acceso-acristalado-thumb.webp";
import detalleLamas from "../assets/proyectos/detalle-lamas.webp";
import detalleLamasThumb from "../assets/proyectos/detalle-lamas-thumb.webp";
import jardinColgante from "../assets/proyectos/jardin-colgante.webp";
import jardinColganteThumb from "../assets/proyectos/jardin-colgante-thumb.webp";
import openSpaceLamas from "../assets/proyectos/open-space-lamas.webp";
import openSpaceLamasThumb from "../assets/proyectos/open-space-lamas-thumb.webp";
import pasilloDespachos from "../assets/proyectos/pasillo-despachos.webp";
import pasilloDespachosThumb from "../assets/proyectos/pasillo-despachos-thumb.webp";
import pasilloIluminacion from "../assets/proyectos/pasillo-iluminacion.webp";
import pasilloIluminacionThumb from "../assets/proyectos/pasillo-iluminacion-thumb.webp";
import techoDiscos from "../assets/proyectos/techo-discos.webp";
import techoDiscosThumb from "../assets/proyectos/techo-discos-thumb.webp";
import zonaDescanso from "../assets/proyectos/zona-descanso.webp";
import zonaDescansoThumb from "../assets/proyectos/zona-descanso-thumb.webp";

export type ProjectStatus = "terminado" | "en-obra";

export interface Project {
  id: string;
  title: string;
  detail: string;
  status: ProjectStatus;
  /** Cómo ocupa la rejilla de la galería. */
  shape: "tall" | "wide" | "normal";
  src: string;
  thumb: string;
  /** Tamaño de la miniatura, para reservar su hueco antes de cargar. */
  width: number;
  height: number;
}

export const projects: readonly Project[] = [
  {
    id: "zona-descanso",
    title: "Zona de descanso",
    detail: "Discos acústicos en techo, banco corrido de madera y office.",
    status: "terminado",
    shape: "tall",
    src: zonaDescanso,
    thumb: zonaDescansoThumb,
    width: 615,
    height: 820,
  },
  {
    id: "techo-discos",
    title: "Techo de discos y lamas",
    detail: "Montaje de discos acústicos y lamas suspendidas con iluminación lineal.",
    status: "en-obra",
    shape: "wide",
    src: techoDiscos,
    thumb: techoDiscosThumb,
    width: 820,
    height: 615,
  },
  {
    id: "open-space-lamas",
    title: "Open space",
    detail: "Lamas acústicas sobre la zona de trabajo, junto a la fachada acristalada.",
    status: "en-obra",
    shape: "normal",
    src: openSpaceLamas,
    thumb: openSpaceLamasThumb,
    width: 820,
    height: 615,
  },
  {
    id: "acceso-acristalado",
    title: "Acceso acristalado",
    detail: "Pasillo con mampara de vidrio, vinilo decorativo y luz indirecta.",
    status: "terminado",
    shape: "tall",
    src: accesoAcristalado,
    thumb: accesoAcristaladoThumb,
    width: 615,
    height: 820,
  },
  {
    id: "jardin-colgante",
    title: "Techo con jardín colgante",
    detail: "Bandejas suspendidas con vegetación y revestimiento de pared en relieve.",
    status: "en-obra",
    shape: "wide",
    src: jardinColgante,
    thumb: jardinColganteThumb,
    width: 820,
    height: 369,
  },
  {
    id: "pasillo-despachos",
    title: "Pasillo de despachos",
    detail: "Lamas de techo a lo largo del pasillo y despachos con frente de vidrio.",
    status: "en-obra",
    shape: "normal",
    src: pasilloDespachos,
    thumb: pasilloDespachosThumb,
    width: 820,
    height: 615,
  },
  {
    id: "pasillo-iluminacion",
    title: "Pasillo con apliques",
    detail: "Apliques de pared, techo de lamas y muro vegetal protegido durante la obra.",
    status: "en-obra",
    shape: "normal",
    src: pasilloIluminacion,
    thumb: pasilloIluminacionThumb,
    width: 820,
    height: 615,
  },
  {
    id: "detalle-lamas",
    title: "Detalle de lamas",
    detail: "Estructura de lamas blancas en techo y pared.",
    status: "en-obra",
    shape: "normal",
    src: detalleLamas,
    thumb: detalleLamasThumb,
    width: 820,
    height: 615,
  },
];
