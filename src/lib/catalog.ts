import "server-only";
import { ObjectId, type WithId } from "mongodb";
import type { ApplianceProduct, CategoryType } from "@/app/portal/storefront/types";
import {
  getCategoriesCollection,
  getProductsCollection,
  type CategoryDocument,
  type ProductDocument,
} from "./db";

/**
 * Reads the catalog from MongoDB (`products` + `categories`) and turns the
 * documents into the shape the shop UI uses. Nothing here is hard-coded:
 * every product comes from the database.
 */

export interface CategoryView {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
}

export async function listCategories(): Promise<CategoryView[]> {
  const docs = await (await getCategoriesCollection()).find({ isActive: true }).sort({ sortOrder: 1 }).toArray();
  return docs.map(toCategoryView);
}

function toCategoryView(c: WithId<CategoryDocument>): CategoryView {
  return { id: c._id.toString(), slug: c.slug, name: c.name, sortOrder: c.sortOrder };
}

/** Converts a product document to the UI shape. `categories` maps categoryId -> category. */
export function toAppProduct(p: WithId<ProductDocument>, categories: Map<string, CategoryView>): ApplianceProduct {
  const category = categories.get(p.categoryId.toString());
  return {
    id: p.sku,
    name: p.name,
    modelCode: p.modelCode,
    category: (category?.slug ?? "Kitchen Tech") as Exclude<CategoryType, "All">,
    price: p.price,
    originalPrice: p.originalPrice || p.price,
    rating: p.ratingAvg ?? 0,
    reviewsCount: p.ratingCount ?? 0,
    wattage: p.specs?.wattage ?? 0,
    inverter: Boolean(p.specs?.inverter),
    energyStar: Boolean(p.specs?.energyStar),
    smartWifi: Boolean(p.specs?.smartWifi),
    ultraQuiet: Boolean(p.specs?.ultraQuiet),
    noiseLevelDb: p.specs?.noiseLevelDb ?? 0,
    cordLengthM: p.specs?.cordLengthM ?? 0,
    circuitBreaker: p.specs?.circuitBreaker ?? "-",
    dimensions: p.specs?.dimensions ?? "-",
    warrantyYears: p.specs?.warrantyYears ?? 1,
    primarySpec: p.specs?.primarySpec ?? "",
    secondarySpec: p.specs?.secondarySpec ?? "",
    badges: {
      discount: p.originalPrice > p.price ? `-${Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)}%` : undefined,
      tech: p.badges?.tech ?? "",
      service: p.badges?.service ?? "Direct Warranty",
    },
    image: p.images?.[0] ?? "",
    inStock: p.status === "active" && p.stock > 0,
    stock: p.stock,
    description: p.description ?? "",
  };
}

async function categoryMap() {
  const docs = await (await getCategoriesCollection()).find().toArray();
  return new Map(docs.map((c) => [c._id.toString(), toCategoryView(c)]));
}

/** Products customers can see (status "active"), newest catalog order kept by sku. */
export async function listProducts(): Promise<ApplianceProduct[]> {
  const [docs, categories] = await Promise.all([
    (await getProductsCollection()).find({ status: "active" }).sort({ sku: 1 }).toArray(),
    categoryMap(),
  ]);
  return docs.map((d) => toAppProduct(d, categories));
}

/** Active products with these SKUs (for pricing an order). */
export async function getProductsBySku(skus: string[]): Promise<ApplianceProduct[]> {
  const [docs, categories] = await Promise.all([
    (await getProductsCollection()).find({ sku: { $in: skus }, status: "active" }).toArray(),
    categoryMap(),
  ]);
  return docs.map((d) => toAppProduct(d, categories));
}

export async function productExists(sku: string) {
  return Boolean(await (await getProductsCollection()).findOne({ sku, status: "active" }, { projection: { _id: 1 } }));
}

export { ObjectId };
