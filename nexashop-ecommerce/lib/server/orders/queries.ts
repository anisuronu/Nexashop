import { fulfilmentStatuses, type FulfilmentStatus } from "../../orders";
import { connectDatabase } from "../database";
import { idSchema } from "../catalogue/validation";
import { Order } from "./model";

const pageSize = 20;

export function statusFilter(value: string | string[] | undefined) {
  return fulfilmentStatuses.find((status) => value === status);
}

export async function listOrders(page: number, filter: { accountId?: string; status?: FulfilmentStatus; pendingReturns?: boolean }) {
  await connectDatabase();
  const { pendingReturns, ...fields } = filter;
  const rows = await Order.find({ ...fields, ...(pendingReturns ? { "returns.status": "requested" as const } : {}) })
    .select("orderNumber status payment.status total createdAt returns.status")
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * pageSize).limit(pageSize + 1).lean();
  return { orders: rows.slice(0, pageSize), hasNext: rows.length > pageSize };
}

export async function findOrder(id: string, accountId?: string) {
  if (!idSchema.safeParse(id).success) return null;
  await connectDatabase();
  return Order.findOne({ _id: id, ...(accountId ? { accountId } : {}) }).lean();
}

export type OrderDetailsData = NonNullable<Awaited<ReturnType<typeof findOrder>>>;
export type OrderSummaryRows = Awaited<ReturnType<typeof listOrders>>["orders"];
