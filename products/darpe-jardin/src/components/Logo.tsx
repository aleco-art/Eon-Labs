import { business } from "../config";
import { LogoMark } from "./icons";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <a href="#inicio" className={`logo${inverted ? " logo--inverted" : ""}`} aria-label={`${business.name}, ir al inicio`}>
      <LogoMark />
      <span className="logo__text">
        <span className="logo__name">
          Darpe <em>Jardín</em>
        </span>
        <span className="logo__tag">Jardinería · {business.city}</span>
      </span>
    </a>
  );
}
