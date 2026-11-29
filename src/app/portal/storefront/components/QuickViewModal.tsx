import { useState } from "react";
import { Minus, Plus, ShoppingCart, Star, Truck, X, ShieldCheck, Zap } from "lucide-react";
import { useContext } from "react";
import { FLASH_PER_ORDER_LIMIT, FlashSaleContext, useEffectivePrice } from "../hooks/useFlashSale";
import Countdown from "./Countdown";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/orderTypes";
import { FREE_SHIPPING_THRESHOLD, INSTALLATION_FEE } from "../constants";
import { formatBaht } from "../pricing";
import { CATEGORY_TH, discountPercent, productDescriptionTH, productNameTH, serviceBadgeTH } from "../th";
import type { ApplianceProduct } from "../types";
import ProductImage from "./ui/ProductImage";
import ProductReviews from "./ProductReviews";

interface QuickViewModalProps {
  product: ApplianceProduct;
  onClose: () => void;
  onOpenCart: () => void;
  rating: { count: number; average: number };
  onReviewSaved?: () => void;
  onAddToCart: (
    product: ApplianceProduct,
    withInstall?: boolean,
    withHaulAway?: boolean,
    e?: React.MouseEvent,
    quantity?: number
  ) => void;
}

export default function QuickViewModal({ product, onClose, onOpenCart, onAddToCart, rating, onReviewSaved }: QuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [withInstall, setWithInstall] = useState(product.badges.service === "Free Install");
  const [withHaulAway, setWithHaulAway] = useState(false);
  const { price, flash, endsAt } = useEffectivePrice(product);
  const sale = useContext(FlashSaleContext);
  const maxQty = flash ? FLASH_PER_ORDER_LIMIT : MAX_QUANTITY_PER_ITEM;
  const discount = discountPercent({ price, originalPrice: product.originalPrice });
  const name = productNameTH(product);

  const specs: Array<[string, string]> = [
    ["หมวดหมู่", CATEGORY_TH[product.category]],
    ["รุ่น", product.modelCode],
    ["คุณสมบัติหลัก", `${product.primarySpec} • ${product.secondarySpec}`],
    ["กำลังไฟ", `${product.wattage.toLocaleString("th-TH")} วัตต์`],
    ["ขนาด", product.dimensions],
    ["ระดับเสียง", `${product.noiseLevelDb} dB`],
    ["เบรกเกอร์ที่แนะนำ", product.circuitBreaker],
    ["รับประกัน", `${product.warrantyYears} ปี`],
  ];

  const add = (andCheckout: boolean) => {
    onAddToCart(product, withInstall, withHaulAway, undefined, quantity);
    onClose();
    if (andCheckout) setTimeout(onOpenCart, 320);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={name}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-lg bg-white shadow-2xl sm:max-w-4xl sm:rounded-sm"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิด"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-6 p-4 sm:grid-cols-[2fr_3fr] sm:p-6">
          <div>
            <div className="aspect-square overflow-hidden bg-slate-100">
              <ProductImage product={product} alt={name} className="h-full w-full" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{productDescriptionTH(product)}</p>
          </div>

          <div className="min-w-0">
            <h2 className="text-lg leading-snug text-slate-900 sm:text-xl">
              <span className="mr-2 rounded-sm bg-ink px-1.5 py-0.5 align-middle text-[11px] font-medium text-white">Official</span>
              {name}
            </h2>
            <div className="mt-2 flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 border-r border-slate-200 pr-3 text-brand">
                <span className="underline">{rating.average.toFixed(1)}</span>
                <Star className="h-3.5 w-3.5 fill-brand" />
              </span>
              <a href="#reviews" className="text-slate-600 hover:text-brand">{rating.count.toLocaleString("th-TH")} รีวิว</a>
            </div>

            {flash && endsAt && (
              <div className="mt-4 flex items-center justify-between gap-2 bg-gradient-to-r from-brand to-brand-dark px-4 py-2 text-white">
                <span className="flex items-center gap-1 font-extrabold italic">
                  <Zap className="h-5 w-5 fill-white" /> FLASH SALE
                </span>
                <span className="flex items-center gap-2 text-xs">
                  สิ้นสุดใน <Countdown endsAt={endsAt} clockOffsetMs={sale?.clockOffsetMs} variant="text" />
                </span>
              </div>
            )}
            <div className={`${flash ? "" : "mt-4 "}flex flex-wrap items-center gap-3 bg-[#fafafa] px-4 py-4`}>
              {discount > 0 && (
                <span className="text-base text-slate-400 line-through">{formatBaht(product.originalPrice)}</span>
              )}
              <span className="text-3xl font-medium text-brand">{formatBaht(price)}</span>
              {discount > 0 && (
                <span className="rounded-sm bg-brand px-1.5 py-0.5 text-xs font-bold text-white">ลด {discount}%</span>
              )}
            </div>

            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-4">
                <dt className="w-24 shrink-0 text-slate-500">การจัดส่ง</dt>
                <dd className="flex items-start gap-2 text-slate-700">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ส่งฟรีเมื่อซื้อครบ {formatBaht(FREE_SHIPPING_THRESHOLD)} • {serviceBadgeTH(product.badges.service)}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 shrink-0 text-slate-500">บริการเสริม</dt>
                <dd className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                    <input type="checkbox" checked={withInstall} onChange={(e) => setWithInstall(e.target.checked)} className="h-4 w-4 accent-brand" />
                    ติดตั้งโดยช่าง (+{formatBaht(INSTALLATION_FEE)} / เครื่อง)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                    <input type="checkbox" checked={withHaulAway} onChange={(e) => setWithHaulAway(e.target.checked)} className="h-4 w-4 accent-brand" />
                    รับเครื่องเก่ากลับ (ฟรี)
                  </label>
                </dd>
              </div>
              <div className="flex items-center gap-4">
                <dt className="w-24 shrink-0 text-slate-500">จำนวน</dt>
                <dd className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-300">
                    <button type="button" aria-label="ลดจำนวน" onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-8 w-8 items-center justify-center border-r border-slate-300 text-slate-600 hover:bg-slate-50">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-12 text-center">{quantity}</span>
                    <button type="button" aria-label="เพิ่มจำนวน" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      className="flex h-8 w-8 items-center justify-center border-l border-slate-300 text-slate-600 hover:bg-slate-50">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-xs text-slate-500">
                    {!product.inStock
                      ? "สินค้าหมด"
                      : flash
                        ? `Flash Sale จำกัด ${FLASH_PER_ORDER_LIMIT} ชิ้น • เหลือ ${Math.max(0, flash.stockLimit - flash.sold)} ชิ้นในรอบนี้`
                        : "มีสินค้า"}
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => add(false)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-sm border border-brand bg-brand-soft text-sm text-brand hover:bg-red-100 disabled:opacity-50"
              >
                <ShoppingCart className="h-5 w-5" />
                เพิ่มไปยังรถเข็น
              </button>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => add(true)}
                className="h-12 flex-1 rounded-sm bg-brand text-sm text-white hover:bg-brand-dark disabled:opacity-50"
              >
                ซื้อสินค้า
              </button>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-brand" /> สินค้าแท้ 100% • รับประกัน {product.warrantyYears} ปี
            </p>

            <h3 className="mt-6 bg-[#fafafa] px-3 py-2 text-sm font-medium uppercase text-slate-800">ข้อมูลจำเพาะ</h3>
            <dl className="mt-2 divide-y divide-slate-100 text-sm">
              {specs.map(([k, v]) => (
                <div key={k} className="flex gap-4 px-3 py-2">
                  <dt className="w-32 shrink-0 text-slate-500">{k}</dt>
                  <dd className="min-w-0 text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>

            <div id="reviews">
              <ProductReviews product={product} onReviewSaved={onReviewSaved} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
