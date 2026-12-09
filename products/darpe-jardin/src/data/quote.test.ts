import { describe, expect, it } from "vitest";
import { business, whatsappHref } from "../config";
import { SERVICES, buildWhatsappMessage, describeValues, formatEstimate, getService, roundNice } from "./quote";

const contact = { name: "Ana", location: "Alhaurín de la Torre", property: "Chalet o casa", timing: "Lo antes posible", comments: "" };

describe("calculadora", () => {
  it("todos los servicios con precio devuelven un rango coherente con sus valores por defecto", () => {
    for (const s of SERVICES) {
      const e = s.estimate({ ...s.defaults });
      if (s.id === "otro") {
        expect(e).toBeNull();
        continue;
      }
      expect(e).not.toBeNull();
      expect(e!.min).toBeGreaterThan(0);
      expect(e!.max).toBeGreaterThan(e!.min);
    }
  });

  it("el mantenimiento semanal cuesta más al mes que el mensual", () => {
    const s = getService("mantenimiento");
    const weekly = s.estimate({ superficie: 300, frecuencia: "semanal", setos: false })!;
    const monthly = s.estimate({ superficie: 300, frecuencia: "mensual", setos: false })!;
    expect(weekly.recurring).toBe(true);
    expect(weekly.min).toBeGreaterThan(monthly.min);
  });

  it("la poda de palmeras escala con la cantidad y aplica descuento por volumen", () => {
    const s = getService("palmeras");
    const one = s.estimate({ cantidad: 1, altura: "media", tipo: "canaria", perfilado: false })!;
    const six = s.estimate({ cantidad: 6, altura: "media", tipo: "canaria", perfilado: false })!;
    expect(six.min).toBeGreaterThan(one.min * 4);
    expect(six.min).toBeLessThan(one.min * 6);
  });

  it("la tala cuesta más que la poda", () => {
    const s = getService("arboles");
    const poda = s.estimate({ trabajo: "poda", cantidad: 1, altura: "alta" })!;
    const tala = s.estimate({ trabajo: "tala", cantidad: 1, altura: "alta" })!;
    expect(tala.min).toBeGreaterThan(poda.min);
  });

  it("ignora valores inválidos sin romperse", () => {
    const e = getService("piscina").estimate({ tamano: "enorme", plan: 42 });
    expect(e).not.toBeNull();
  });

  it("redondea a cifras limpias", () => {
    expect(roundNice(123.4)).toBe(125);
    expect(roundNice(1234)).toBe(1230);
    expect(roundNice(4321)).toBe(4300);
  });

  it("formatea el rango en euros", () => {
    expect(formatEstimate({ min: 1050, max: 1750, recurring: false })).toBe("1.050 € – 1.750 €");
    expect(formatEstimate({ min: 80, max: 110, recurring: true })).toBe("80 € – 110 € al mes");
  });
});

describe("mensaje de WhatsApp", () => {
  it("incluye servicio, detalles, estimación y datos de contacto", () => {
    const s = getService("palmeras");
    const values = { cantidad: 3, altura: "alta", tipo: "washingtonia", perfilado: true };
    const msg = buildWhatsappMessage(business.name, s, values, contact);
    expect(msg).toContain("*Servicio:* Poda de palmeras");
    expect(msg).toContain("• Número de palmeras: 3 palmeras");
    expect(msg).toContain("• Altura aproximada: Más de 10 m");
    expect(msg).toContain("• Perfilado y limpieza de tronco: Sí");
    expect(msg).toContain("Estimación de la web:");
    expect(msg).toContain("*Nombre:* Ana");
    expect(msg).not.toContain("*Comentarios:*");
  });

  it("para «Otro trabajo» no inventa precio", () => {
    const s = getService("otro");
    const msg = buildWhatsappMessage(business.name, s, { descripcion: "Desbroce de parcela" }, contact);
    expect(msg).toContain("• Describe el trabajo: Desbroce de parcela");
    expect(msg).not.toContain("Estimación");
  });

  it("omite los interruptores desactivados en el resumen", () => {
    const lines = describeValues(getService("mantenimiento"), { superficie: 200, frecuencia: "semanal", setos: false });
    expect(lines.map((l) => l.label)).toEqual(["Superficie aproximada del jardín", "¿Cada cuánto?"]);
  });

  it("genera un enlace wa.me al número del negocio con el texto codificado", () => {
    const href = whatsappHref("Hola, ¿qué tal?");
    expect(href).toBe(`https://wa.me/34656952478?text=${encodeURIComponent("Hola, ¿qué tal?")}`);
  });
});
