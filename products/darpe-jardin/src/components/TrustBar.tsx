import { HeartHandshake, MessageSquareMore, ShieldCheck, TreePalm } from "lucide-react";
import { business } from "../config";

const items = [
  { icon: HeartHandshake, title: `Desde ${business.foundedYear}`, text: "Empresa familiar" },
  { icon: TreePalm, title: "Trabajos en altura", text: "Palmeras y árboles por trepa" },
  { icon: ShieldCheck, title: "Sin compromiso", text: "Presupuesto claro y cerrado" },
  { icon: MessageSquareMore, title: "Trato directo", text: "Por teléfono o WhatsApp" },
];

export function TrustBar() {
  return (
    <section className="trustbar" aria-label="Por qué confiar en nosotros">
      <ul className="container trustbar__inner">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <span className="trustbar__icon">
              <Icon size={22} aria-hidden="true" />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
