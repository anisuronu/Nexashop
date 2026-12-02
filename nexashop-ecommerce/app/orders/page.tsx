import type { Metadata } from "next";
import Link from "next/link";
import { pageNumber } from "../../lib/server/catalogue/queries";
import { listOrders } from "../../lib/server/orders/queries";
import { requireUser } from "../../lib/server/session";
import { OrderList } from "../components/order-list";
import { Pagination } from "../components/pagination";
import { SiteHeader } from "../components/site-header";

export const metadata: Metadata = { title: "My orders · Nexashop" };

export default async function MyOrdersPage({ searchParams }: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const user = await requireUser("/orders");
  const page = pageNumber((await searchParams).page);
  const { orders, hasNext } = await listOrders(page, { accountId: user.id });

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
        <h1 className="font-serif text-5xl">My orders</h1>
        <div className="mt-6"><OrderList orders={orders} /></div>
        <Pagination page={page} hasNext={hasNext} path="/orders" />
        <Link href="/products" className="mt-6 inline-flex font-semibold text-[#e1ed9d] underline">Continue shopping</Link>
      </main>
    </>
  );
}
