export const maxLineQuantity = 99;
export const maxCartVariants = 40;
export const maxWishlistProducts = 80;

export type CartLine = {
  productId: string;
  sku: string;
  quantity: number;
};

export type ShoppingList = {
  cart: CartLine[];
  wishlist: string[];
};

export type ActionState = { error?: string; success?: string };
