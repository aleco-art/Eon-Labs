const euros = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  // En español, Intl no separa los miles de cifras de 4 dígitos ("4500 €"). Lo forzamos.
  useGrouping: "always",
});

export function formatEuros(value: number): string {
  return euros.format(Math.round(value));
}

export function formatRange(min: number, max: number): string {
  return `${formatEuros(min)} – ${formatEuros(max)}`;
}

const list = new Intl.ListFormat("es", { style: "long", type: "conjunction" });

export function joinList(items: readonly string[]): string {
  return list.format(items);
}
