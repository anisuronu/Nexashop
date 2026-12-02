import { notFound } from "next/navigation";
import { matchAttributes, matchLabels } from "../../../lib/discovery";
import { listCategories } from "../../../lib/server/catalogue/queries";
import { adminOutfits } from "../../../lib/server/discovery/catalogue";
import { codesForProducts } from "../../../lib/server/discovery/configuration";
import { requireUser } from "../../../lib/server/session";
import { ActionForm } from "../../components/action-form";
import { fieldClass } from "../../components/form-styles";
import { AdminShell } from "../admin-shell";
import { updateOutfit } from "../discovery-actions";

type OutfitRow = Awaited<ReturnType<typeof adminOutfits>>[number];
type Categories = Awaited<ReturnType<typeof listCategories>>;

export default async function OutfitRulesPage() {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const [rules, categories] = await Promise.all([adminOutfits(), listCategories()]);
  const codes = await codesForProducts(rules.flatMap(({ sourceProduct, targetProducts }) => [...(sourceProduct ? [sourceProduct] : []), ...targetProducts]));

  return (
    <AdminShell section="Outfits">
      <h1 className="font-serif text-4xl">Outfit recommendations</h1>
      <p className="my-4 text-[#d3d7c7]">Recommendations use available products. Lower priority numbers appear first.</p>
      <div className="my-6 grid gap-3">
        <details className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <summary className="cursor-pointer text-lg font-semibold">Add category rule</summary>
          <div className="mt-5"><OutfitForm kind="category" categories={categories} codes={codes} /></div>
        </details>
        <details className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <summary className="cursor-pointer text-lg font-semibold">Add curated outfit</summary>
          <div className="mt-5"><OutfitForm kind="curated" categories={categories} codes={codes} /></div>
        </details>
      </div>
      <h2 className="mb-3 text-xl font-semibold">Saved rules</h2>
      <div className="grid gap-3">
        {rules.length === 0 && <p className="text-[#d3d7c7]">No matching rules yet.</p>}
        {rules.map((rule) => (
          <details key={String(rule._id)} className="rounded-2xl border border-white/15 p-5">
            <summary className="cursor-pointer font-semibold">{rule.name} · {rule.active ? "Enabled" : "Disabled"}</summary>
            <div className="mt-5"><OutfitForm kind={rule.kind} categories={categories} codes={codes} rule={rule} /></div>
          </details>
        ))}
      </div>
    </AdminShell>
  );
}

function OutfitForm({ kind, categories, codes, rule }: {
  kind: "category" | "curated"; categories: Categories; codes: Map<string, string>; rule?: OutfitRow;
}) {
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));
  return (
    <ActionForm action={updateOutfit} label={rule ? "Save outfit rule" : kind === "category" ? "Add category rule" : "Add curated outfit"}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={rule ? String(rule._id) : ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Rule name<input required name="name" maxLength={100} className={fieldClass} defaultValue={rule?.name} /></label>
        <label>Priority<input required name="rank" type="number" min={0} max={9999} className={fieldClass} defaultValue={rule?.rank ?? 10} /></label>
        {kind === "category" ? (
          <>
            {([["sourceCategory", "Apply to"], ["targetCategory", "Match with"]] as const).map(([field, label]) => (
              <label key={field}>{label}
                <select required name={field} className={fieldClass} defaultValue={rule?.[field] ? String(rule[field]) : ""}>
                  <option value="">Choose a category</option>
                  {categories.map(({ id, name, parentId }) => <option value={id} key={id}>{parentId ? categoryNames.get(parentId) + " / " : ""}{name}</option>)}
                </select>
              </label>
            ))}
            <label>Matching condition
              <select name="match" className={fieldClass} defaultValue={rule?.match ?? "any"}>
                {matchAttributes.map((value) => <option value={value} key={value}>{matchLabels[value]}</option>)}
              </select>
            </label>
          </>
        ) : (
          <>
            <label>Source product code<input required name="sourceCode" maxLength={40} className={fieldClass} defaultValue={rule?.sourceProduct ? codes.get(String(rule.sourceProduct)) : undefined} /></label>
            <label>Matching product codes<input required name="products" maxLength={150} className={fieldClass} defaultValue={rule?.targetProducts.map((id) => codes.get(String(id))).filter(Boolean).join(", ")} placeholder="PANTS-002, CAP-003" /></label>
          </>
        )}
      </div>
      <label className="flex gap-2"><input name="active" type="checkbox" defaultChecked={rule?.active ?? true} /> Enable this rule</label>
    </ActionForm>
  );
}
