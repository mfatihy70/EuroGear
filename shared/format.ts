import type { Field, Hardware, Product } from "./types";

export const TYPE_LABELS: Record<string, string> = {
  cpu: "CPU",
  gpu: "GPU",
  ram: "RAM",
  storage: "Storage",
  motherboard: "Motherboard",
  psu: "Power supply",
  case: "Case",
  cooler: "Cooler",
};

export const eur = (cents: number) =>
  new Intl.NumberFormat("de-AT", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
export const productTitle = (p: Product) =>
  `${p.hardware.brand} ${p.hardware.model}`;

export function stockText(p: Product) {
  if (p.stock === null) return "Stock not tracked by seller";
  return p.stock === 0 ? "Sold out" : `${p.stock} in stock`;
}

// rows for the spec table on the detail page: brand, model, then every spec with its unit
export function specRows(fields: Field[], hw: Hardware) {
  const specs = fields.map((f) => ({
    label: f.label,
    value:
      hw[f.key] == null ? "–" : `${hw[f.key]}${f.unit ? " " + f.unit : ""}`,
  }));
  return [
    { label: "Brand", value: hw.brand },
    { label: "Model", value: hw.model },
    ...specs,
  ];
}

// what the product card shows, used by both card implementations
export const cardValues = (p: Product) => ({
  image: p.imageUrl,
  noImage: !p.imageUrl,
  typeLabel: TYPE_LABELS[p.type],
  title: productTitle(p),
  href: `/product/${p.id}`,
  seller: p.seller?.name,
  price: eur(p.priceCents),
});
