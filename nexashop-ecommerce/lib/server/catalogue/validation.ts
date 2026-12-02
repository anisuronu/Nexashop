import { z } from "zod";
import { attributeLabels, collections, productStatuses } from "../../catalogue";

export const idSchema = z.string().regex(/^[0-9a-f]{24}$/i, "Invalid item ID.");
const shortText = z.string().trim().min(1, "Enter all required fields.").max(100);
const sku = z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/, "Use up to 40 letters, digits, dashes or underscores for a code or SKU.");

const slug = z.string().trim().min(1).max(120)
  .regex(/^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u, "Use letters, digits and hyphens for the slug.")
  .toLowerCase();

const price = z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/, "Enter a valid price with up to two decimal places.")
  .transform((value) => {
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  });

export const categoryInput = z.object({
  id: z.union([idSchema, z.literal("")]),
  name: shortText,
  slug,
  parentId: z.union([idSchema, z.literal("")]),
});

export const productInput = z.object({
  id: z.union([idSchema, z.literal("")]),
  version: z.string().regex(/^\d{1,10}$/).transform(Number),
  name: shortText,
  slug,
  code: sku,
  categoryId: idSchema,
  collection: z.enum(collections),
  status: z.enum(productStatuses),
  description: z.string().trim().max(4000),
  price: price.refine((value) => value > 0, "Enter a price above zero."),
  salePrice: z.union([price, z.literal("").transform(() => null)]),
  keepImages: z.array(idSchema).max(4),
  attributes: z.record(z.enum(Object.keys(attributeLabels) as [keyof typeof attributeLabels]), z.string().trim().max(300)),
  variants: z.array(z.object({
    sku,
    size: shortText,
    color: shortText,
    archived: z.boolean(),
    chestCm: z.string().transform((value) => value.trim() ? Number(value) : null).pipe(z.number().min(20).max(400).nullable()),
    waistCm: z.string().transform((value) => value.trim() ? Number(value) : null).pipe(z.number().min(20).max(400).nullable()),
  })).min(1, "Add at least one variant.").max(30),
}).superRefine((value, context) => {
  if (value.salePrice !== null && value.salePrice >= value.price) {
    context.addIssue({ code: "custom", message: "Sale price must be lower than regular price." });
  }
  if (new Set(value.variants.map((variant) => variant.sku)).size !== value.variants.length) {
    context.addIssue({ code: "custom", message: "Each variant needs a unique SKU." });
  }
  const options = value.variants.filter((variant) => !variant.archived);
  if (new Set(options.map(({ size, color }) => JSON.stringify([size.toLowerCase(), color.toLowerCase()]))).size !== options.length) {
    context.addIssue({ code: "custom", message: "Active variants must have distinct size and colour combinations." });
  }
  if (value.status === "active" && options.length === 0) {
    context.addIssue({ code: "custom", message: "An active product needs at least one available variant option." });
  }
});

export const stockInput = z.object({
  productId: idSchema,
  sku,
  delta: z.string().regex(/^-?\d{1,6}$/, "Enter a whole-number change.").transform(Number)
    .refine((value) => value !== 0, "Enter a stock change other than zero."),
  reason: z.string().trim().min(3, "Enter a reason for this stock change.").max(200),
});

export function makeSlug(value: string) {
  return value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}
