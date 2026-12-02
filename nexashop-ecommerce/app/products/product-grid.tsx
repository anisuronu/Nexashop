import Link from "next/link";
import { money, type CatalogueProduct } from "../../lib/catalogue";
import { ProductPhoto } from "./product-image";

export function ProductGrid({ products }: { products: CatalogueProduct[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

export function ProductCard({ product }: { product: CatalogueProduct }) {
  return (
    <Link href={"/products/" + encodeURIComponent(product.slug)} className="group block rounded-2xl">
      <ProductPhoto id={product.imageIds[0]} name={product.name} />
      <h2 className="mt-3 break-words font-semibold group-hover:underline">{product.name}</h2>
      <div className="mt-1 flex flex-wrap gap-x-2 text-sm">
        <span>{money(product.salePrice ?? product.price)}</span>
        {product.salePrice !== null && <s className="text-[#d3d7c7]">{money(product.price)}</s>}
      </div>
    </Link>
  );
}
