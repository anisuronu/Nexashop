import type { ProductVariant } from "./catalogue";

export const measurements = ["chestCm", "waistCm"] as const;
export type Measurement = (typeof measurements)[number];

export function suggestSize(variants: ProductVariant[], body: Partial<Record<Measurement, number>>, relaxed: boolean) {
  const requested = measurements.filter((field) => typeof body[field] === "number");
  if (!requested.length) return undefined;
  return variants.filter((variant) => !variant.archived && variant.stock > 0)
    .flatMap((variant) => {
      let space = 0;
      for (const field of requested) {
        const garment = variant[field];
        const ease = field === "chestCm" ? (relaxed ? 8 : 4) : (relaxed ? 5 : 2);
        if (garment == null || garment < body[field]! + ease) return [];
        space += garment - body[field]! - ease;
      }
      return [{ variant, space }];
    })
    .sort((a, b) => a.space - b.space || a.variant.sku.localeCompare(b.variant.sku))[0]?.variant;
}
