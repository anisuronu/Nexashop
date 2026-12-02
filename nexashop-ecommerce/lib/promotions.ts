export type PriceLine = {
  productId: string;
  sku: string;
  quantity: number;
  price: number;
  categoryId: string;
};

export type DiscountKind = "fixed" | "percent" | "free";

export type BundleRule = {
  id: string;
  name: string;
  recipe: { productId: string; quantity: number }[];
  eligibleProducts: string[];
  eligibleCategories: string[];
  quantity: number;
  kind: DiscountKind;
  value: number;
  maxPerOrder: number;
};

export type CouponRule = {
  id: string;
  code: string;
  kind: "fixed" | "percent";
  value: number;
  minimum: number;
};

export type Discount = { id: string; name: string; kind: "bundle" | "coupon"; amount: number; shares: number[] };

export function allocateDiscount(amount: number, weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (!amount || !total) return weights.map(() => 0);
  const denominator = BigInt(total);
  const rows = weights.map((weight, index) => {
    const numerator = BigInt(amount) * BigInt(weight);
    return { index, share: Number(numerator / denominator), remainder: numerator % denominator };
  });
  let left = amount - rows.reduce((sum, row) => sum + row.share, 0);
  const ranked = [...rows].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  for (const row of ranked) {
    if (!left) break;
    row.share++;
    left--;
  }
  return rows.map(({ share }) => share);
}

function bundleDiscount(lines: PriceLine[], bundle: BundleRule): Discount {
  const remaining = lines.map(({ quantity }) => quantity);
  const shares = lines.map(() => 0);
  const ranked = lines.map((_, i) => i).sort((a, b) => lines[b].price - lines[a].price || a - b);
  const matches = (line: PriceLine) => bundle.eligibleProducts.includes(line.productId) || bundle.eligibleCategories.includes(line.categoryId);

  for (let run = 0; run < bundle.maxPerOrder; run++) {
    const chosen = lines.map(() => 0);
    const needs = bundle.recipe.length
      ? bundle.recipe.map(({ productId, quantity }) => ({ productId, quantity }))
      : [{ productId: "", quantity: bundle.quantity }];
    for (const need of needs) {
      for (const i of ranked) {
        if (need.quantity === 0) break;
        if (need.productId ? lines[i].productId !== need.productId : !matches(lines[i])) continue;
        chosen[i] = Math.min(remaining[i], need.quantity);
        need.quantity -= chosen[i];
      }
    }
    if (needs.some(({ quantity }) => quantity > 0)) break;
    const gross = chosen.map((count, i) => count * lines[i].price);
    const total = gross.reduce((sum, value) => sum + value, 0);
    if (bundle.kind === "free") {
      let free = bundle.value;
      for (const i of [...ranked].reverse()) {
        const count = Math.min(free, chosen[i]);
        shares[i] += count * lines[i].price;
        free -= count;
      }
    } else {
      const amount = bundle.kind === "fixed" ? Math.max(0, total - bundle.value) : Math.floor(total * bundle.value / 100);
      allocateDiscount(amount, gross).forEach((share, i) => { shares[i] += share; });
    }
    chosen.forEach((count, i) => { remaining[i] -= count; });
  }

  return { id: bundle.id, name: bundle.name, kind: "bundle", amount: shares.reduce((sum, value) => sum + value, 0), shares };
}

export function priceBasket(lines: PriceLine[], bundles: BundleRule[], coupon?: CouponRule) {
  const gross = lines.map(({ price, quantity }) => price * quantity);
  const subtotal = gross.reduce((sum, value) => sum + value, 0);
  let discount: Discount | undefined;
  for (const bundle of bundles) {
    const candidate = bundleDiscount(lines, bundle);
    if (candidate.amount > (discount?.amount ?? 0)) discount = candidate;
  }
  if (coupon && subtotal >= coupon.minimum) {
    const amount = coupon.kind === "fixed" ? Math.min(coupon.value, subtotal) : Math.floor(subtotal * coupon.value / 100);
    if (amount > 0 && amount >= (discount?.amount ?? 0)) {
      discount = { id: coupon.id, name: coupon.code, kind: "coupon", amount, shares: allocateDiscount(amount, gross) };
    }
  }
  return { subtotal, discount, total: subtotal - (discount?.amount ?? 0) };
}

export function allocatedRefund(net: number, quantity: number, returned: number) {
  return Number(BigInt(net) * BigInt(returned) / BigInt(quantity));
}
