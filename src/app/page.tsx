// "/" shows the customer storefront. The page lives in ./portal/storefront so
// both URLs share one cart, checkout and order flow. (The previous single-file
// copy of this page is kept in ./_legacy/storefront-original.tsx.)
export { default } from "./portal/storefront/page";

// Read products from MongoDB on every request (route config must be set in this file).
export const dynamic = "force-dynamic";
