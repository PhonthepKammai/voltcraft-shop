import { SearchX } from "lucide-react";
import type React from "react";
import type { ApplianceProduct } from "../types";
import { combinedRating } from "../reviews";
import type { ReviewSummaryMap } from "../hooks/useReviewSummary";
import ProductCard from "./ProductCard";

interface ProductGridProps {
  products: ApplianceProduct[];
  wishlistIds: string[];
  addingProductId: string | null;
  addedSuccessId: string | null;
  reviewSummary: ReviewSummaryMap;
  onResetFilters: () => void;
  onQuickView: (product: ApplianceProduct) => void;
  onToggleWishlist: (productId: string, e?: React.MouseEvent) => void;
  onAddToCart: (product: ApplianceProduct, withInstall?: boolean, withHaulAway?: boolean, e?: React.MouseEvent) => void;
}

export default function ProductGrid({
  products,
  wishlistIds,
  addingProductId,
  addedSuccessId,
  reviewSummary,
  onResetFilters,
  onQuickView,
  onToggleWishlist,
  onAddToCart,
}: ProductGridProps) {
  return (
    <section aria-label="รายการสินค้า">
      <div className="mb-2 border-b-4 border-brand bg-white py-3 text-center text-base font-medium uppercase text-brand">
        สินค้าแนะนำประจำวัน
      </div>
      {products.length === 0 ? (
        <div className="rounded-sm bg-white px-4 py-16 text-center">
          <SearchX className="mx-auto h-14 w-14 text-slate-300" />
          <h2 className="mt-3 text-base text-slate-700">ไม่พบสินค้าที่ตรงกับการค้นหา</h2>
          <p className="mt-1 text-sm text-slate-500">ลองใช้คำค้นหาอื่น หรือล้างตัวกรองที่เลือกไว้</p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 h-10 rounded-sm bg-brand px-6 text-sm text-white hover:bg-brand-dark"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              isAdding={addingProductId === product.id}
              isAdded={addedSuccessId === product.id}
              rating={combinedRating(product, reviewSummary[product.id])}
              onQuickView={onQuickView}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
