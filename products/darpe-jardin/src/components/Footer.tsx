import { business, fullAddress, phoneHref } from "../config";
import { Logo } from "./Logo";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo inverted />
          <p>
            Empresa familiar de jardinería en {business.city} desde {business.foundedYear}. Mantenimiento de jardines y piscinas,
            poda de palmeras y árboles, diseño y creación de jardines.
          </p>
        </div>
        <nav aria-label="Pie de página">
          <h2>Servicios</h2>
          <ul>
            <li><a href="#servicios">Mantenimiento de jardines</a></li>
            <li><a href="#servicios">Poda de palmeras</a></li>
            <li><a href="#servicios">Poda y tala de árboles</a></li>
            <li><a href="#servicios">Mantenimiento de piscinas</a></li>
            <li><a href="#servicios">Diseño de jardines</a></li>
          </ul>
        </nav>
        <div>
          <h2>Contacto</h2>
          <ul>
            <li><a href={phoneHref}>{business.phoneDisplay}</a></li>
            <li>{fullAddress}</li>
            <li><a href="#presupuesto">Calcular presupuesto</a></li>
          </ul>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {year} {business.name}. Todos los derechos reservados.</span>
      </div>
    </footer>
  );
}
