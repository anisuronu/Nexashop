import { notFound } from "next/navigation";
import { requireUser } from "../../../lib/server/session";
import { listCategories } from "../../../lib/server/catalogue/queries";
import { AdminShell } from "../admin-shell";
import { updateCategory } from "../catalogue-actions";
import { ActionForm } from "../../components/action-form";
import { fieldClass } from "../../components/form-styles";

export default async function CategoriesPage() {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const categories = await listCategories();
  const parents = categories.filter((category) => category.parentId === null);
  const byId = new Map(categories.map((category) => [category.id, category.name]));

  return (
    <AdminShell section="Categories">
      <h1 className="font-serif text-4xl">Categories</h1>
      <section aria-labelledby="add-category" className="my-6 rounded-2xl border border-white/15 bg-[#222c1e] p-5 sm:p-6">
        <h2 id="add-category" className="mb-5 text-xl font-semibold">Add a category</h2>
        <ActionForm action={updateCategory} label="Add category">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>Name<input name="name" required maxLength={100} className={fieldClass} /></label>
            <label>Slug (optional)<input name="slug" maxLength={120} className={fieldClass} /></label>
            <label>Parent category
              <select name="parentId" className={fieldClass}>
                <option value="">Top-level category</option>
                {parents.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </div>
        </ActionForm>
      </section>
      <h2 className="mb-3 text-xl font-semibold">Existing categories</h2>
      {categories.length === 0 && <p className="text-[#d3d7c7]">Create the first category before adding products.</p>}
      <div className="grid gap-3">
        {categories.map(({ id, name, slug, parentId }) => (
          <details key={id} className="rounded-2xl border border-white/15 p-5">
            <summary className="cursor-pointer font-semibold">{parentId ? byId.get(parentId) + " / " : ""}{name}</summary>
            <div className="mt-5">
              <ActionForm action={updateCategory} label="Save category">
                <input type="hidden" name="id" value={id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>Name<input name="name" required defaultValue={name} maxLength={100} className={fieldClass} /></label>
                  <label>Slug<input name="slug" required defaultValue={slug} maxLength={120} className={fieldClass} /></label>
                </div>
              </ActionForm>
            </div>
          </details>
        ))}
      </div>
    </AdminShell>
  );
}
