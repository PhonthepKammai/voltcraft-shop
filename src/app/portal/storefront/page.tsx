import { listCategories, listProducts } from "@/lib/catalog";
import type { CatalogCategory } from "./catalogContext";
import { getFlashRounds } from "./flashSale";
import StorefrontClient from "./StorefrontClient";
import type { ApplianceProduct } from "./types";

// Always read the catalog fresh, so admin changes show up on the next page load.
export const dynamic = "force-dynamic";

/** Shop page: loads products and categories from MongoDB, then renders the client UI. */
export default async function StorefrontPage() {
  let products: ApplianceProduct[] = [];
  let categories: CatalogCategory[] = [];
  let dbError = false;
  try {
    const [productList, categoryList] = await Promise.all([listProducts(), listCategories()]);
    products = productList;
    categories = categoryList.map((c) => ({
      slug: c.slug as CatalogCategory["slug"],
      name: c.name,
      count: productList.filter((p) => p.category === c.slug).length,
    }));
  } catch (error) {
    console.error("[storefront] catalog unavailable", error);
    dbError = true;
  }

  const now = new Date();
  const { current, next } = getFlashRounds(now, products);
  return (
    <StorefrontClient
      products={products}
      categories={categories}
      initialFlash={{ current, next, serverTime: now.toISOString() }}
      dbError={dbError}
    />
  );
}
