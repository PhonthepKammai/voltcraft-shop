import { Zap } from "lucide-react";
import { useCatalog } from "../catalogContext";
import { formatBaht } from "../pricing";
import { productNameTH } from "../th";
import type { FlashSaleState } from "../hooks/useFlashSale";
import type { ApplianceProduct } from "../types";
import Countdown from "./Countdown";
import ProductImage from "./ui/ProductImage";

interface FlashSaleSectionProps {
  sale: FlashSaleState;
  onQuickView: (product: ApplianceProduct) => void;
}

function roundLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
}

export default function FlashSaleSection({ sale, onQuickView }: FlashSaleSectionProps) {
  const { current, next, clockOffsetMs } = sale;
  const { products } = useCatalog();
  if (current.items.length === 0) return null;

  return (
    <section aria-label="Flash Sale" className="rounded-sm bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex items-center gap-1 text-xl font-extrabold italic text-brand">
            <Zap className="h-6 w-6 fill-brand" /> FLASH SALE
          </h2>
          <Countdown endsAt={current.endsAt} clockOffsetMs={clockOffsetMs} />
          <span className="text-xs text-slate-500">
            รอบ {roundLabel(current.startsAt)}–{roundLabel(current.endsAt)} น. • รอบถัดไป {roundLabel(next.startsAt)} น.
          </span>
        </div>
        <span className="text-xs text-slate-500">จำกัด 2 ชิ้นต่อคำสั่งซื้อ</span>
      </div>

      <div className="flex gap-2 overflow-x-auto p-3 sm:p-4">
        {current.items.map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          const left = Math.max(0, item.stockLimit - item.sold);
          const pct = Math.min(100, Math.round((item.sold / item.stockLimit) * 100));
          const off = Math.round(((product.price - item.flashPrice) / product.price) * 100);
          const name = productNameTH(product);
          return (
            <button
              key={item.productId}
              type="button"
              onClick={() => onQuickView(product)}
              className="group w-40 shrink-0 text-left sm:w-44"
            >
              <div className="relative aspect-square overflow-hidden bg-slate-100">
                <ProductImage product={product} alt={name} className="h-full w-full transition group-hover:scale-105" />
                <span className="absolute right-0 top-0 bg-brand px-1.5 py-1 text-[11px] font-bold leading-none text-white">-{off}%</span>
                {left === 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">ขายหมดแล้ว</span>
                )}
              </div>
              <p className="mt-2 line-clamp-1 text-xs text-slate-700">{name}</p>
              <p className="text-center text-lg font-medium text-brand">{formatBaht(item.flashPrice)}</p>
              <p className="text-center text-[11px] text-slate-400 line-through">{formatBaht(product.price)}</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-red-100">
                <div className="h-full rounded-full bg-gradient-to-r from-brand to-orange-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-center text-[11px] text-slate-600">
                {left === 0 ? "ขายหมดแล้ว" : item.sold === 0 ? `เหลือ ${left} ชิ้นในรอบนี้` : `ขายแล้ว ${item.sold} • เหลือ ${left}`}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
