"use client";

import { createContext, useContext } from "react";
import type { ApplianceProduct, CategoryType } from "./types";

/** A category from the `categories` collection, with its active product count. */
export interface CatalogCategory {
  slug: Exclude<CategoryType, "All">;
  name: string;
  count: number;
}

export interface Catalog {
  products: ApplianceProduct[];
  categories: CatalogCategory[];
}

/** Products and categories loaded from MongoDB by the server page. */
export const CatalogContext = createContext<Catalog>({ products: [], categories: [] });

export function useCatalog() {
  return useContext(CatalogContext);
}
