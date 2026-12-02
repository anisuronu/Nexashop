import { z } from "zod";
import { dayEnd, dayStart } from "../../discovery";
import { Category, Product } from "../catalogue/models";
import { idSchema } from "../catalogue/validation";
import { connectDatabase } from "../database";
import { Bundle, Coupon } from "./models";

export class PromotionError extends Error {}

const date = z.union([z.iso.date(), z.literal("")]);
const amount = z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/, "Enter an amount with up to two decimal places.").transform((value) => {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
});
const integer = (max: number) => z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max));
const common = {
  id: z.union([idSchema, z.literal("")]),
  active: z.boolean(), from: date, to: date,
};

export const couponCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,31}$/, "Enter a valid coupon code.");
const couponSchema = z.object({
  ...common, code: couponCode, kind: z.enum(["fixed", "percent"]), value: z.string(),
  minimum: amount, limit: z.union([integer(1_000_000), z.literal("").transform(() => null)]),
});

const bundleSchema = z.object({
  ...common,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(500),
  mode: z.enum(["recipe", "mix"]),
  products: z.string().max(4000),
  categoryId: z.union([idSchema, z.literal("")]),
  quantity: z.string(),
  kind: z.enum(["fixed", "percent", "free"]),
  value: z.string(),
  maxPerOrder: integer(20),
});

function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new PromotionError(result.error.issues[0].message);
  return result.data;
}

function schedule({ from, to, active }: { from: string; to: string; active: boolean }) {
  if (from && to && from > to) throw new PromotionError("End date must be on or after the start date.");
  return { startsAt: from ? dayStart(from) : null, endsAt: to ? dayEnd(to) : null, active };
}

function formValues(form: FormData) {
  return { ...Object.fromEntries(form), active: form.get("active") === "on" };
}

export async function saveCoupon(form: FormData) {
  const input = parse(couponSchema, formValues(form));
  const value = parse(input.kind === "fixed" ? amount : integer(100), input.value);
  if (value <= 0) throw new PromotionError("Discount must be greater than zero.");
  const fields = { ...schedule(input), code: input.code, kind: input.kind, value, minimum: input.minimum, limit: input.limit };
  await connectDatabase();
  await Coupon.init();
  if (input.id) {
    if (!(await Coupon.updateOne({ _id: input.id }, { $set: fields })).matchedCount) throw new PromotionError("Coupon not found.");
  } else {
    await Coupon.create(fields);
  }
}

export async function saveBundle(form: FormData) {
  const input = parse(bundleSchema, formValues(form));
  const entries = input.products.toUpperCase().trim().split(/[\s,]+/).filter(Boolean);
  const recipe = input.mode === "recipe";
  const parsed = entries.map((entry) => {
    const [code, count, extra] = entry.split(":");
    if (extra !== undefined || (recipe ? !count : count !== undefined)) throw new PromotionError("Enter the products in the format shown.");
    return { code: parse(z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/), code), quantity: recipe ? parse(integer(8), count) : 0 };
  });
  if (parsed.length > 60 || new Set(parsed.map(({ code }) => code)).size !== parsed.length) {
    throw new PromotionError("Use up to 60 distinct product codes.");
  }
  const quantity = recipe ? parsed.reduce((sum, item) => sum + item.quantity, 0) : parse(integer(8), input.quantity);
  if (quantity < 2 || quantity > 8 || (!recipe && !parsed.length && !input.categoryId)) {
    throw new PromotionError("A bundle needs 2 to 8 units and eligible products or a category.");
  }
  const value = parse(input.kind === "fixed" ? amount : integer(input.kind === "free" ? quantity - 1 : 100), input.value);
  await connectDatabase();
  const products = await Product.find({ code: { $in: parsed.map(({ code }) => code) } }).select("_id code").lean();
  const byCode = new Map(products.map((product) => [product.code, product._id]));
  if (products.length !== parsed.length) throw new PromotionError("Check that all product codes exist.");
  if (!recipe && input.categoryId && !await Category.exists({ _id: input.categoryId })) throw new PromotionError("Category not found.");
  const fields = {
    ...schedule(input), name: input.name, description: input.description, categoryId: recipe ? null : input.categoryId || null,
    recipe: recipe ? parsed.map(({ code, quantity }) => ({ productId: byCode.get(code)!, quantity })) : [],
    productIds: recipe ? [] : parsed.map(({ code }) => byCode.get(code)!),
    quantity, kind: input.kind, value, maxPerOrder: input.maxPerOrder,
  };
  if (input.id) {
    if (!(await Bundle.updateOne({ _id: input.id }, { $set: fields })).matchedCount) throw new PromotionError("Bundle not found.");
  } else {
    await Bundle.create(fields);
  }
}
