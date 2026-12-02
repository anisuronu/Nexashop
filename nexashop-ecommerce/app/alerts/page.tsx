import Link from "next/link";
import { money } from "../../lib/catalogue";
import { orderDate } from "../../lib/orders";
import { alertView } from "../../lib/server/retention/alerts";
import { requireUser } from "../../lib/server/session";
import { ActionForm } from "../components/action-form";
import { SiteHeader } from "../components/site-header";
import { changeAlerts } from "../retention-actions";

export default async function AlertsPage() {
  const user = await requireUser("/alerts");
  const { subscriptions, events, products } = await alertView(user.id);

  return (
    <><SiteHeader /><main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
      <h1 className="font-serif text-5xl">Shopping alerts</h1>
      <p className="mt-3 text-[#d3d7c7]">Watch prices and sold-out variants from a product page or your wishlist.</p>
      <section className="mt-7" aria-labelledby="updates">
        <h2 id="updates" className="mb-4 text-2xl font-semibold">Recent updates</h2>
        {events.some(({ unread }) => unread) && (
          <div className="mb-4"><ActionForm action={changeAlerts} label="Mark all as read" secondary>
            <input type="hidden" name="operation" value="read" />
          </ActionForm></div>
        )}
        {events.length ? (
          <ul className="grid gap-3">
            {events.map((event) => {
              const product = products.get(String(event.productId));
              return <li key={String(event._id)} className="rounded-2xl border border-white/15 bg-[#222c1e] p-4">
                {product ? <Link href={"/products/" + encodeURIComponent(product.slug)} className="font-semibold text-[#e1ed9d] underline">{product.name}</Link> : <p>Product unavailable</p>}
                <p className="mt-2">{event.kind === "price" ? "Price dropped from " + money(event.before) + " to " + money(event.after) : event.sku + " came back in stock"}</p>
                <p className="mt-1 text-sm text-[#d3d7c7]">{orderDate(event.createdAt)}{event.unread && " · New"}</p>
              </li>;
            })}
          </ul>
        ) : <p>No updates yet.</p>}
      </section>
      <section className="mt-10" aria-labelledby="watching">
        <h2 id="watching" className="mb-4 text-2xl font-semibold">Watching</h2>
        {subscriptions.length ? (
          <ul className="grid gap-3">
            {subscriptions.map((item) => {
              const product = products.get(String(item.productId));
              return <li key={String(item._id)} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/15 p-4">
                <div><p>{product?.name ?? "Product unavailable"}</p><p className="text-sm text-[#d3d7c7]">{item.kind === "price" ? "Price drops" : "Restocks · " + item.sku}</p></div>
                <ActionForm action={changeAlerts} label="Stop watching" secondary>
                  <input type="hidden" name="id" value={String(item._id)} /><input type="hidden" name="operation" value="remove" />
                </ActionForm>
              </li>;
            })}
          </ul>
        ) : <Link href="/products" className="text-[#e1ed9d] underline">Browse products</Link>}
      </section>
    </main></>
  );
}
