import { Heart, Star, ShoppingCart, Check, Zap } from "lucide-react";
import { useEffectivePrice } from "../hooks/useFlashSale";
import type React from "react";
import { formatBaht } from "../pricing";
import { discountPercent, productNameTH, serviceBadgeTH } from "../th";
import ProductImage from "./ui/ProductImage";
import type { ApplianceProduct } from "../types";

interface ProductCardProps {
  product: ApplianceProduct;
  isWishlisted: boolean;
  isAdding: boolean;
  isAdded: boolean;
  rating: { count: number; average: number };
  onQuickView: (product: ApplianceProduct) => void;
  onToggleWishlist: (productId: string, e?: React.MouseEvent) => void;
  onAddToCart: (product: ApplianceProduct, withInstall?: boolean, withHaulAway?: boolean, e?: React.MouseEvent) => void;
}

export default function ProductCard({
  product,
  isWishlisted,
  isAdding,
  isAdded,
  rating,
  onQuickView,
  onToggleWishlist,
  onAddToCart,
}: ProductCardProps) {
  const { price, flash } = useEffectivePrice(product);
  const discount = discountPercent({ price, originalPrice: product.originalPrice });
  const name = productNameTH(product);

  return (
    <article
      onClick={() => onQuickView(product)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-sm border border-transparent bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition hover:-translate-y-px hover:border-brand hover:shadow-md"
    >
      <div className="relative aspect-square w-full bg-slate-100">
        <ProductImage product={product} alt={name} className="h-full w-full" />
        <span className="absolute left-0 top-2 rounded-r-sm bg-ink px-1.5 py-0.5 text-[10px] font-medium text-white">
          Official
        </span>
        {flash && (
          <span className="absolute bottom-0 left-0 flex items-center gap-0.5 bg-brand px-1.5 py-0.5 text-[10px] font-bold italic text-white">
            <Zap className="h-3 w-3 fill-white" /> FLASH SALE
          </span>
        )}
        {discount > 0 && (
          <span className="absolute right-0 top-0 flex h-9 w-9 flex-col items-center justify-center bg-brand text-[11px] font-bold leading-none text-white">
            {discount}%
            <span className="mt-0.5 text-[9px] font-medium text-white [text-shadow:0_0_2px_rgba(0,0,0,0.3)]">ลด</span>
          </span>
        )}
        <button
          type="button"
          onClick={(e) => onToggleWishlist(product.id, e)}
          aria-label={isWishlisted ? "นำออกจากที่ชอบ" : "เพิ่มในที่ชอบ"}
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-sm hover:text-brand"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-brand text-brand" : ""}`} />
        </button>
        {!product.inStock && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-medium text-white">สินค้าหมด</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-2">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-slate-800 sm:text-sm">{name}</h3>
        <div className="mt-1 flex flex-wrap gap-1">
          <span className="rounded-sm border border-brand px-1 text-[10px] text-brand">{serviceBadgeTH(product.badges.service)}</span>
          {product.inverter && <span className="rounded-sm border border-emerald-600 px-1 text-[10px] text-emerald-700">อินเวอร์เตอร์</span>}
        </div>

        <div className="mt-auto pt-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-medium text-brand">{formatBaht(price)}</span>
            {discount > 0 && (
              <span className="truncate text-[11px] text-slate-400 line-through">{formatBaht(product.originalPrice)}</span>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-1">
            <span className="flex items-center gap-0.5 text-[11px] text-slate-500">
              <Star className="h-3 w-3 fill-[#ffce3d] text-[#ffce3d]" />
              {rating.average.toFixed(1)}
              <span className="ml-1">({rating.count.toLocaleString("th-TH")} รีวิว)</span>
            </span>
            <button
              type="button"
              disabled={!product.inStock || isAdding}
              onClick={(e) => onAddToCart(product, false, false, e)}
              aria-label="เพิ่มลงรถเข็น"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition ${
                isAdded
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-brand bg-brand-soft text-brand hover:bg-brand hover:text-white"
              } disabled:opacity-50`}
            >
              {isAdding ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : isAdded ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
