export const collections = ["Men", "Women", "Kids", "Unisex"] as const;
export const productStatuses = ["draft", "active", "archived"] as const;
export const attributeLabels = {
  brand: "Brand",
  fabric: "Fabric",
  fit: "Fit",
  pattern: "Pattern",
  style: "Style",
  occasion: "Occasion",
  season: "Season",
  tags: "Tags",
  seoTitle: "SEO title",
  seoDescription: "SEO description",
} as const;

export type ProductAttributes = Partial<Record<keyof typeof attributeLabels, string>>;

export type ProductVariant = {
  sku: string;
  size: string;
  color: string;
  stock: number;
  archived: boolean;
  chestCm?: number | null;
  waistCm?: number | null;
};

export type CatalogueProduct = {
  id: string;
  version: number;
  name: string;
  slug: string;
  code: string;
  categoryId: string;
  collection: (typeof collections)[number];
  description: string;
  price: number;
  salePrice: number | null;
  status: (typeof productStatuses)[number];
  attributes: ProductAttributes;
  imageIds: string[];
  variants: ProductVariant[];
};

export function money(poisha: number) {
  return "৳" + new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 2,
  }).format(poisha / 100);
}

export function imageURL(id: string) {
  return "/api/v1/product-images/" + id;
}

export function hasStock(product: CatalogueProduct) {
  return product.variants.some(({ archived, stock }) => !archived && stock > 0);
}
