import { collections, hasStock, money } from "../../catalogue";
import type { ShoppingAnswer } from "../../assistant";
import { shopPath } from "../../storefront-filters";
import { browseProducts, findPublicProduct } from "../catalogue/queries";
import { matchingOutfit, publicCampaign, publicCampaigns } from "../discovery/catalogue";
import { budgetAmount, buildBudgetPlans } from "../promotions/planner";

function empty(text: string, href?: string, link?: string): ShoppingAnswer {
  return { text, products: [], href, link };
}

const seasonNames: Record<string, string> = { winter: "winter", summer: "summer", spring: "spring", monsoon: "monsoon", "শীত": "winter", "গ্রীষ্ম": "summer", "বর্ষা": "monsoon", eid: "eid", "ঈদ": "eid" };
const seasonMatch = /\b(winter|summer|spring|monsoon|eid|ramadan)\b|শীত|গ্রীষ্ম|বর্ষা|ঈদ/u;

export async function answerShopping(question: string, context: string): Promise<ShoppingAnswer> {
  const text = question.toLowerCase().replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
  if (/\b(photo|picture|image|visual)\b|ছবি|ফটো/u.test(text)) {
    return empty("Upload a reference photo to compare colours and patterns against in-stock products.", "/visual-search", "Find by photo");
  }
  if (/\b(budget|under|within|bdt|taka|tk)\b|৳|বাজেট|টাকা|মধ্যে/u.test(text)) {
    const figures = [...text.replace(/\bsize\s+\d{2}\b/g, "").matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)];
    const value = figures.at(-1)?.[0].replaceAll(",", "") ?? "";
    const maximum = budgetAmount(value);
    if (!maximum) return empty("Tell me the maximum you want to spend in BDT, for example “casual outfit under ৳2,500”.");
    const style = text.match(/\b(casual|formal|streetwear|sporty|vintage)\b/)?.[1] ?? (text.includes("ক্যাজুয়াল") ? "casual" : "");
    const audience = collections.find((value) => new RegExp("\\b" + value + "\\b", "i").test(text)) ?? "";
    const size = text.match(/\bsize\s+(xs|s|m|l|xl|xxl|[0-9]{2})\b/i)?.[1] ?? "";
    const detectedSeason = text.match(seasonMatch)?.[0] ?? "";
    const season = seasonNames[detectedSeason] ?? detectedSeason;
    const href = "/budget?" + new URLSearchParams({ maximum: value, style, audience, size, season });
    const [best] = await buildBudgetPlans({ maximum, minimum: 0, audience, size, style, season, occasion: "", keep: [], exclude: "" });
    if (!best) return empty("I couldn't find an in-stock selection within that budget and those filters.", href, "Change budget filters");

    const items = new Map<string, { name: string; count: number; product: typeof best.entries[number]["product"] }>();
    for (const { product } of best.entries) {
      items.set(product.id, { name: product.name, count: (items.get(product.id)?.count ?? 0) + 1, product });
    }
    return {
      text: [...items.values()].map(({ name, count }) => count + " × " + name).join(", ")
        + " totals " + money(best.pricing.total) + " before delivery"
        + (best.pricing.discount ? " with " + best.pricing.discount.name : "") + ".",
      products: [...items.values()].map(({ product }) => product), href, link: "Explore this budget",
    };
  }
  if (/\b(match(?:es|ing)?|wear with|complete|outfit|goes with)\b|মানাবে|মিলবে|সাথে/u.test(text)) {
    const product = context ? await findPublicProduct(context) : null;
    if (!product) return empty("Open a product and use “Ask about this item” so I can look up the outfit rules for it.", "/products", "Choose a product");
    const look = await matchingOutfit(product);
    const href = "/products/" + encodeURIComponent(product.slug);
    return look
      ? { text: look.name + " pairs " + product.name + " with the available items below.", products: look.products, href, link: "Choose sizes and colours" }
      : empty("There is no in-stock outfit configured for " + product.name + " right now.", href, "View product");
  }
  const requestedSeason = text.match(seasonMatch)?.[0];
  if (requestedSeason || /\bcollection\b|কালেকশন/u.test(text)) {
    const season = requestedSeason ? seasonNames[requestedSeason] ?? requestedSeason : "";
    const campaigns = await publicCampaigns();
    const best = campaigns.find((campaign) => !season || (campaign.name + " " + campaign.description).toLowerCase()
      .split(/\s+/).some((word) => word.includes(season) || word.includes(requestedSeason ?? season)));
    if (best) {
      const campaign = await publicCampaign(best.slug);
      const products = campaign?.products.filter(hasStock).slice(0, 4) ?? [];
      return {
        text: best.name + (products.length ? " has these products in stock." : " is published. Its products are currently unavailable."),
        products, href: "/collections/" + encodeURIComponent(best.slug), link: "Open collection",
      };
    }
    return empty("There is no matching published collection right now.", "/collections", "See published collections");
  }
  if (/\b(personal|for me|recommendations)\b|আমার জন্য/u.test(text)) {
    return empty("Open For you to set favourite categories and optionally use your wishlist and delivered purchases.", "/recommendations", "Open For you");
  }

  const q = text.replace(/\b(show|find|search|browse|looking|give|can|you|me|some|please|for|the|want)\b/g, " ")
    .replace(/[?!.]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!q) return empty("Ask for a product, an outfit within a budget, a published collection, or photo search.");
  const { products } = await browseProducts(1, { q, stock: "1" }, undefined, 4);
  const href = shopPath({ q, stock: "1" });
  return products.length ? { text: "These in-stock items match your search.", products, href, link: "See all matching items" }
    : empty("I couldn't find an in-stock item matching that search. Try a product name, brand or product code.", href, "Open search");
}
