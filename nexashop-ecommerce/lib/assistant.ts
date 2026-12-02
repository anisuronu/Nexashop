import type { CatalogueProduct } from "./catalogue";

export type ShoppingAnswer = { text: string; products: CatalogueProduct[]; href?: string; link?: string };
export type ShoppingTurn = { question: string; answer: ShoppingAnswer };
export type ShoppingThread = { turns: ShoppingTurn[]; error?: string };
