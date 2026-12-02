import { z } from "zod";
import { shippingZones, fulfilmentStatuses } from "../../orders";
import { maxLineQuantity } from "../../shopping";
import { idSchema } from "../catalogue/validation";

const phone = z.string().trim().transform((value) => value.replace(/[\s()-]/g, ""))
  .refine((value) => /^(?:\+?88)?01\d{9}$/.test(value), "Enter a valid Bangladeshi mobile number.");
const reason = z.string().trim().min(3, "Enter a reason.").max(250);

export const checkoutInput = z.object({
  requestKey: z.uuid(),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
  name: z.string().trim().min(2, "Enter the recipient name.").max(100),
  phone,
  address: z.string().trim().min(8, "Enter the full delivery address.").max(300),
  district: z.string().trim().min(2, "Enter the city or district.").max(100),
  zone: z.enum(shippingZones),
  points: z.string().regex(/^\d{1,9}$/, "Enter a valid number of points.").transform(Number).prefault("0"),
}).refine(({ district, zone }) => {
  const isDhaka = /^(dhaka|ঢাকা)$/iu.test(district);
  return isDhaka === (zone === "dhaka");
}, "Select the delivery area that matches your district. For Dhaka district, enter Dhaka or ঢাকা.");

export const cancellationInput = z.object({ orderId: idSchema, reason });
export const transitionInput = z.object({
  orderId: idSchema,
  status: z.enum(fulfilmentStatuses),
  collectedCash: z.boolean(),
});
export const returnInput = z.object({
  orderId: idSchema,
  requestId: z.uuid(),
  sku: z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,39}$/),
  quantity: z.string().regex(/^\d{1,2}$/).transform(Number)
    .refine((value) => value > 0 && value <= maxLineQuantity, "Enter a valid return quantity."),
  reason,
});
export const resolveReturnInput = z.object({
  orderId: idSchema,
  requestId: z.uuid(),
  resolution: z.enum(["approved", "rejected"]),
  refundedCash: z.boolean(),
});

export type CheckoutInput = z.output<typeof checkoutInput>;
export type ReturnInput = z.output<typeof returnInput>;
export type ResolveReturnInput = z.output<typeof resolveReturnInput>;
