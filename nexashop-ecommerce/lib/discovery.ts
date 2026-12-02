export const campaignKinds = ["featured", "seasonal", "trending"] as const;
export const matchAttributes = ["any", "collection", "color", "fabric", "fit", "pattern", "style", "occasion", "season", "price"] as const;
export const matchLabels: Record<(typeof matchAttributes)[number], string> = {
  any: "Category only", collection: "Compatible collection", color: "Same available colour",
  fabric: "Same fabric", fit: "Same fit", pattern: "Same pattern", style: "Same style",
  occasion: "Same occasion", season: "Same season", price: "Similar price",
};

const dhakaDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" });

export function dayField(date?: Date | null) {
  return date ? dhakaDay.format(date) : "";
}

export function dayStart(value: string) {
  return new Date(value + "T00:00:00+06:00");
}

export function dayEnd(value: string) {
  return new Date(value + "T23:59:59.999+06:00");
}
