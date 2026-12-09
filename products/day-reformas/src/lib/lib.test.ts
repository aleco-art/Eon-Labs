import { describe, expect, it } from "vitest";
import { googleReviewUrl } from "../config/business";
import { clampArea, estimate, type QuoteInput } from "./estimate";
import { formatEuros, formatRange } from "./format";
import { reviewDraft } from "./review";
import { quoteMessage, whatsappLink } from "./whatsapp";

const bathroom: QuoteInput = { workType: "bano", area: 5, quality: "estandar", extras: [], timing: "pronto" };

describe("estimate", () => {
  it("multiplies the area by the price range and rounds outward to 50 €", () => {
    const result = estimate(bathroom);
    expect(result.min).toBe(4000);
    expect(result.max).toBe(6250);
    expect(result.lines).toHaveLength(1);
  });

  it("applies the quality factor", () => {
    const premium = estimate({ ...bathroom, quality: "premium" });
    expect(premium.min).toBe(5600);
    expect(premium.max).toBe(8750);
  });

  it("adds per-m² extras before percentage extras and the rush surcharge last", () => {
    const result = estimate({
      workType: "pladur",
      area: 100,
      quality: "estandar",
      extras: ["demolicion", "gestion"],
      timing: "urgente",
    });
    // Obra 3200–5800 + demolición 1800–3200 = 5000–9000; gestión +5 % = 5250–9450; urgencia +10 % = 5775–10395.
    expect(result.min).toBe(5750);
    expect(result.max).toBe(10400);
    expect(result.lines.map((line) => line.label)).toEqual([
      "Pladur y falsos techos · 100 m² · Estándar",
      "Demolición y escombros",
      "Gestión integral (+5 %)",
      "Lo antes posible (+10 %)",
    ]);
  });

  it("rounds to 100 € above 10.000 €", () => {
    const result = estimate({ ...bathroom, workType: "integral", area: 83 });
    expect(result.min % 100).toBe(0);
    expect(result.max % 100).toBe(0);
  });

  it("keeps the area inside the range of the work type", () => {
    expect(clampArea("bano", 400)).toBe(15);
    expect(clampArea("bano", 0)).toBe(2);
    expect(clampArea("bano", Number.NaN)).toBe(2);
    expect(estimate({ ...bathroom, area: 999 }).lines[0]?.label).toContain("15 m²");
  });
});

describe("format", () => {
  it("groups thousands even for four-digit amounts", () => {
    expect(formatEuros(4500).replace(/\s/g, " ")).toBe("4.500 €");
    expect(formatRange(4000, 12500).replace(/\s/g, " ")).toBe("4.000 € – 12.500 €");
  });
});

describe("whatsapp", () => {
  it("builds a wa.me link with the encoded message", () => {
    expect(whatsappLink("Hola, ¿qué tal?", "34600000000")).toBe(
      "https://wa.me/34600000000?text=Hola%2C%20%C2%BFqu%C3%A9%20tal%3F",
    );
  });

  it("writes the quote with the chosen options and only the contact fields filled in", () => {
    const text = quoteMessage({ ...bathroom, extras: ["diseno"] }, estimate(bathroom), {
      name: "  Lucía ",
      town: "",
      notes: "Quiero plato de ducha",
    });
    expect(text).toContain("• Trabajo: Baño");
    expect(text).toContain("• Extras: Diseño de interiores");
    expect(text).toContain("Me llamo Lucía.");
    expect(text).not.toContain("La obra es en");
    expect(text).toContain("Detalles: Quiero plato de ducha");
  });
});

describe("review", () => {
  it("drafts a positive review from the chosen highlights", () => {
    expect(reviewDraft({ stars: 5, workType: "cocina", highlights: ["puntualidad", "limpieza", "plazo"] })).toBe(
      "Experiencia excelente con Day Reformas. Nos hicieron la reforma de la cocina. Destaco la puntualidad, la limpieza en la obra y que cumplieron el plazo. ¡Totalmente recomendables!",
    );
  });

  it("keeps low ratings neutral and without a recommendation", () => {
    const text = reviewDraft({ stars: 2, workType: null, highlights: ["trato"] });
    expect(text).toBe("Experiencia mejorable con Day Reformas. Lo positivo: el trato.");
  });

  it("opens the direct review form only when there is a Place ID", () => {
    expect(googleReviewUrl("ChIJabc")).toBe("https://search.google.com/local/writereview?placeid=ChIJabc");
    expect(googleReviewUrl("")).toBe("https://share.google/3gdRgZCMzUnuTiFQS");
  });
});
