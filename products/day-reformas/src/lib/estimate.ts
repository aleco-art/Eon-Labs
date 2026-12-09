import {
  extras as allExtras,
  qualities,
  timings,
  workTypes,
  type ExtraId,
  type QualityId,
  type TimingId,
  type WorkTypeId,
} from "../config/pricing";

export interface QuoteInput {
  workType: WorkTypeId;
  area: number;
  quality: QualityId;
  extras: readonly ExtraId[];
  timing: TimingId;
}

export interface EstimateLine {
  label: string;
  min: number;
  max: number;
}

export interface Estimate {
  min: number;
  max: number;
  lines: EstimateLine[];
}

function find<T extends { id: string }>(list: readonly T[], id: string): T {
  const item = list.find((entry) => entry.id === id);
  if (!item) throw new Error(`Opción desconocida: ${id}`);
  return item;
}

/** Redondea a 50 € por debajo de 10.000 € y a 100 € por encima. */
function roundDown(value: number): number {
  const step = value < 10_000 ? 50 : 100;
  return Math.floor(value / step) * step;
}

function roundUp(value: number): number {
  const step = value < 10_000 ? 50 : 100;
  return Math.ceil(value / step) * step;
}

export function clampArea(workType: WorkTypeId, area: number): number {
  const { min, max } = find(workTypes, workType).area;
  if (!Number.isFinite(area)) return min;
  return Math.min(max, Math.max(min, Math.round(area)));
}

export function estimate(input: QuoteInput): Estimate {
  const type = find(workTypes, input.workType);
  const quality = find(qualities, input.quality);
  const timing = find(timings, input.timing);
  const area = clampArea(input.workType, input.area);

  const lines: EstimateLine[] = [
    {
      label: `${type.label} · ${area} m² · ${quality.label}`,
      min: area * type.pricePerM2[0] * quality.factor,
      max: area * type.pricePerM2[1] * quality.factor,
    },
  ];

  for (const extra of allExtras) {
    if (extra.kind !== "perM2" || !input.extras.includes(extra.id)) continue;
    lines.push({ label: extra.label, min: area * extra.pricePerM2[0], max: area * extra.pricePerM2[1] });
  }

  const works = { min: sum(lines, "min"), max: sum(lines, "max") };

  for (const extra of allExtras) {
    if (extra.kind !== "percent" || !input.extras.includes(extra.id)) continue;
    lines.push({
      label: `${extra.label} (+${Math.round(extra.percent * 100)} %)`,
      min: works.min * extra.percent,
      max: works.max * extra.percent,
    });
  }

  if (timing.surcharge > 0) {
    const subtotal = { min: sum(lines, "min"), max: sum(lines, "max") };
    lines.push({
      label: `${timing.label} (+${Math.round(timing.surcharge * 100)} %)`,
      min: subtotal.min * timing.surcharge,
      max: subtotal.max * timing.surcharge,
    });
  }

  return {
    min: roundDown(sum(lines, "min")),
    max: roundUp(sum(lines, "max")),
    lines: lines.map((line) => ({ ...line, min: Math.round(line.min), max: Math.round(line.max) })),
  };
}

function sum(lines: readonly EstimateLine[], key: "min" | "max"): number {
  return lines.reduce((total, line) => total + line[key], 0);
}
