import Link from "next/link";
import { collections, money } from "../../lib/catalogue";
import { listCategories } from "../../lib/server/catalogue/queries";
import { reportCategoryIds } from "../../lib/server/discovery/sales";
import { budgetAmount, buildBudgetPlans } from "../../lib/server/promotions/planner";
import { ActionForm } from "../components/action-form";
import { buttonClass, fieldClass } from "../components/form-styles";
import { SiteHeader } from "../components/site-header";
import { addPromotionSelection } from "../promotion-actions";

export default async function BudgetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const value = (key: string) => typeof query[key] === "string" ? query[key].slice(0, 100).trim() : "";
  const [categories, maximum, minimum] = [await listCategories(), budgetAmount(value("maximum")), budgetAmount(value("minimum"))];
  const config = Object.fromEntries(["maximum", "minimum", "audience", "category", "size", "style", "occasion", "season"].map((key) => [key, value(key)]));
  const keep = (Array.isArray(query.keep) ? query.keep : query.keep ? [query.keep] : []).slice(0, 7);
  const invalid = Boolean(config.maximum) && (maximum <= 0 || minimum > maximum || Boolean(config.minimum && !minimum && !/^0(?:\.0{1,2})?$/.test(config.minimum)));
  const plans = !invalid && maximum > 0 ? await buildBudgetPlans({
    maximum, minimum, audience: collections.find((item) => item === config.audience) ?? "",
    size: config.size, style: config.style, occasion: config.occasion, season: config.season,
    categoryIds: reportCategoryIds(config.category, categories), keep, exclude: value("exclude"),
  }) : [];
  return (
    <><SiteHeader /><main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-serif text-5xl">Shop within a budget</h1>
      <p className="mt-3 text-[#d3d7c7]">Find in-stock items within your merchandise budget. Totals include eligible bundle savings.</p>
      <form action="/budget" method="get" className="my-6 grid gap-4 rounded-2xl border border-white/15 p-5 sm:grid-cols-2 lg:grid-cols-4">
        {([["maximum", "Maximum (BDT)"], ["minimum", "Minimum (optional)"], ["size", "Size"], ["style", "Style"], ["occasion", "Occasion"], ["season", "Season"]] as const).map(([key, label]) => (
          <label key={key}>{label}<input name={key} required={key === "maximum"} inputMode={["maximum","minimum"].includes(key) ? "decimal" : undefined} defaultValue={config[key]} className={fieldClass} /></label>
        ))}
        <label>Collection<select name="audience" defaultValue={config.audience} className={fieldClass}><option value="">All</option>{collections.map((label) => <option key={label}>{label}</option>)}</select></label>
        <label>Category<select name="category" defaultValue={config.category} className={fieldClass}><option value="">All</option>{categories.map(({ id, slug, name }) => <option key={id} value={slug}>{name}</option>)}</select></label>
        <div><button className={buttonClass}>Find combinations</button></div>
      </form>
      {invalid && <p role="alert" className="text-[#ffc3ae]">Enter a valid budget range.</p>}
      {!invalid && maximum > 0 && !plans.length && <p>No in-stock combinations matched these filters.</p>}
      {keep.length > 0 && <Link href={"/budget?" + new URLSearchParams(config)} className="mb-5 inline-block text-[#e1ed9d] underline">Show all combinations</Link>}
      <div className="grid gap-4">
        {plans.map(({ entries, pricing }) => (
          <section key={entries.map(({ key }) => key).join(",")} className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
            <ul className="mb-4 space-y-3">
              {entries.map((item, index) => {
                const replace = new URLSearchParams(config);
                for (const other of entries.filter((_, i) => i !== index)) replace.append("keep", other.key);
                replace.set("exclude", item.key);
                return <li key={item.key + index} className="flex flex-wrap justify-between gap-3">
                  <div><Link href={"/products/" + encodeURIComponent(item.product.slug)} className="font-semibold underline">{item.product.name}</Link>
                    <p className="text-sm text-[#d3d7c7]">{item.size} · {item.color} · {money(item.price)}</p></div>
                  {entries.length > 1 && <Link href={"/budget?" + replace} className="text-sm text-[#e1ed9d] underline">Replace item {index + 1}</Link>}
                </li>;
              })}
            </ul>
            <p className="mb-4 font-semibold">Total {money(pricing.total)}{pricing.discount && " · " + pricing.discount.name + " saves " + money(pricing.discount.amount)}</p>
            <ActionForm action={addPromotionSelection} label="Add selection to cart">
              <input type="hidden" name="maximum" value={maximum} />
              {entries.map(({ key }, index) => <input name="unit" type="hidden" key={key + index} value={key} />)}
            </ActionForm>
          </section>
        ))}
      </div>
    </main></>
  );
}
