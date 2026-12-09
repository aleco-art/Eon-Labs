import { HeartHandshake, MessageSquareMore, TreePalm, Waves } from "lucide-react";
import { business, yearsOfExperience } from "../config";
import { photos } from "../data/content";
import { Reveal } from "./Reveal";

const reasons = [
  {
    icon: HeartHandshake,
    title: "Empresa familiar",
    text: `Cuidamos jardines desde ${business.foundedYear}. Trato cercano y atención personal en cada trabajo.`,
  },
  {
    icon: TreePalm,
    title: "Especialistas en altura",
    text: "Podamos palmeras y árboles grandes con técnicas de trepa, trabajando de forma segura y cuidando el resto del jardín.",
  },
  {
    icon: Waves,
    title: "Jardín y piscina",
    text: "Un único profesional para el exterior de tu casa: césped, plantas, palmeras y piscina.",
  },
  {
    icon: MessageSquareMore,
    title: "Comunicación directa",
    text: "Hablas con quien hace el trabajo, por teléfono o WhatsApp. Sin intermediarios.",
  },
];

export function WhyUs() {
  return (
    <section className="section" id="nosotros" aria-labelledby="nosotros-title">
      <div className="container why">
        <Reveal className="why__media">
          <img
            className="why__photo why__photo--a"
            src={photos.canaria.src}
            alt={photos.canaria.alt}
            width={photos.canaria.width}
            height={photos.canaria.height}
            loading="lazy"
          />
          <img
            className="why__photo why__photo--b"
            src={photos.piscina.src}
            alt={photos.piscina.alt}
            width={photos.piscina.width}
            height={photos.piscina.height}
            loading="lazy"
          />
          <div className="why__stamp">
            <strong>{business.foundedYear}</strong>
            <span>Desde</span>
          </div>
        </Reveal>
        <div className="why__copy">
          <Reveal>
            <p className="eyebrow">Por qué {business.name}</p>
            <h2 id="nosotros-title">Oficio, cercanía y {yearsOfExperience()} años de experiencia</h2>
            <p className="why__lead">
              Somos una empresa familiar de {business.city} dedicada al diseño, la creación y el mantenimiento de jardines.
              Nos gusta el trabajo bien hecho y que nuestros clientes no tengan que preocuparse de nada.
            </p>
          </Reveal>
          <ul className="why__list">
            {reasons.map(({ icon: Icon, title, text }, i) => (
              <Reveal as="li" key={title} delay={i * 70}>
                <span className="why__icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
