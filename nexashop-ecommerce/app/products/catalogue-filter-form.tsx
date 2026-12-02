import Link from "next/link";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { collections } from "../../lib/catalogue";
import type { CatalogueFilters } from "../../lib/storefront-filters";
import { buttonClass, fieldClass } from "../components/form-styles";

export function CatalogueFilterForm({ filters, categories, sizes, colors }: {
  filters: CatalogueFilters;
  categories: { id: string; parentId: string | null; slug: string; name: string }[];
  sizes: string[];
  colors: string[];
}) {
  const roots = categories.filter(({ parentId }) => parentId === null);
  const hasFilters = Object.entries(filters).some(([key, value]) => value && (key !== "sort" || value !== "newest"));

  return (
    <form method="get" action="/products" className="mt-6 grid gap-x-5 gap-y-4 rounded-2xl border border-white/15 bg-[#222c1e] p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
      <label className="block text-sm font-semibold sm:col-span-2">
        Search products
        <span className="relative block">
          <Search className="pointer-events-none absolute top-3 left-3 text-[#d3d7c7]" size={20} aria-hidden="true" />
          <input name="q" type="search" placeholder="Name, brand or product code" maxLength={80}
            className={fieldClass + " pl-10"} defaultValue={filters.q} />
        </span>
      </label>
      <FilterSelect label="Category" name="category" value={filters.category} empty="All categories">
        {roots.map((category) => (
          <optgroup key={category.id} label={category.name}>
            <option value={category.slug}>{category.name}</option>
            {categories.filter(({ parentId }) => parentId === category.id).map((child) => (
              <option key={child.id} value={child.slug}>{child.name}</option>
            ))}
          </optgroup>
        ))}
      </FilterSelect>
      <FilterSelect label="Collection" name="collection" value={filters.collection} empty="All collections">
        {collections.map((collection) => <option key={collection}>{collection}</option>)}
      </FilterSelect>
      <FilterSelect label="Size" name="size" value={filters.size} empty="All sizes">
        {sizes.map((size) => <option key={size}>{size}</option>)}
      </FilterSelect>
      <FilterSelect label="Colour" name="color" value={filters.color} empty="All colours">
        {colors.map((color) => <option key={color}>{color}</option>)}
      </FilterSelect>
      <FilterSelect label="Sort by" name="sort" value={filters.sort}>
        <option value="newest">Newest</option>
        <option value="price-low">Price, low to high</option>
        <option value="price-high">Price, high to low</option>
      </FilterSelect>
      <label className="inline-flex items-center gap-2 self-end py-3 text-sm font-semibold">
        <input name="stock" type="checkbox" value="1" defaultChecked={Boolean(filters.stock)} />
        In stock only
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button className={buttonClass}>Apply filters</button>
        {hasFilters && <Link href="/products" className="text-sm font-semibold text-[#e1ed9d] underline">Clear filters</Link>}
      </div>
    </form>
  );
}

function FilterSelect({ label, name, value, empty, children }: {
  label: string;
  name: string;
  value: string;
  empty?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold">{label}
      <select name={name} defaultValue={value} className={fieldClass}>
        {empty && <option value="">{empty}</option>}
        {children}
      </select>
    </label>
  );
}
