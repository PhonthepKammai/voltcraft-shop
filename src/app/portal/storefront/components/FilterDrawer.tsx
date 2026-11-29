import { X } from "lucide-react";
import { DEFAULT_MAX_PRICE } from "../constants";
import { WATTAGE_TH } from "../th";
import type { ProductFiltersApi, WattageTier } from "../types";

interface FilterDrawerProps {
  filters: ProductFiltersApi;
}

const TIERS: WattageTier[] = ["All", "Low (<500W)", "Medium (500W-1500W)", "High (>1500W)"];

export default function FilterDrawer({ filters }: FilterDrawerProps) {
  const f = filters;
  const close = () => f.setIsFilterDrawerOpen(false);
  const toAmount = (baht: number) => Math.max(0, Math.round(baht));

  const toggles: Array<{ label: string; checked: boolean; set: (v: boolean) => void }> = [
    { label: "ประหยัดไฟ (Energy Star / เบอร์ 5)", checked: f.onlyEnergyStar, set: f.setOnlyEnergyStar },
    { label: "ระบบอินเวอร์เตอร์", checked: f.onlyInverter, set: f.setOnlyInverter },
    { label: "เชื่อมต่อ Wi-Fi / แอปมือถือ", checked: f.onlySmartWifi, set: f.setOnlySmartWifi },
    { label: "เสียงเงียบพิเศษ", checked: f.onlyUltraQuiet, set: f.setOnlyUltraQuiet },
    { label: "เฉพาะสินค้าที่ชอบ", checked: f.onlyWishlist, set: f.setOnlyWishlist },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={close}>
      <aside
        onClick={(e) => e.stopPropagation()}
        aria-label="ตัวกรองสินค้า"
        className="flex h-full w-full max-w-sm flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-medium">ตัวกรองค้นหา</h2>
          <button type="button" onClick={close} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center text-slate-500 hover:text-slate-900">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
          <div>
            <h3 className="mb-3 font-medium text-slate-800">ช่วงราคา (บาท)</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label="ราคาต่ำสุด"
                value={f.minPrice}
                onChange={(e) => f.setMinPrice(Math.min(toAmount(Number(e.target.value) || 0), f.maxPrice))}
                className="h-9 w-full rounded-sm border border-slate-300 px-2 outline-none focus:border-slate-500"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label="ราคาสูงสุด"
                value={f.maxPrice}
                onChange={(e) => f.setMaxPrice(Math.max(toAmount(Number(e.target.value) || 0), f.minPrice))}
                className="h-9 w-full rounded-sm border border-slate-300 px-2 outline-none focus:border-slate-500"
              />
            </div>
            <input
              type="range"
              min={0}
              max={DEFAULT_MAX_PRICE}
              step={500}
              value={f.maxPrice}
              onChange={(e) => f.setMaxPrice(Math.max(Number(e.target.value), f.minPrice))}
              aria-label="ปรับราคาสูงสุด"
              className="mt-3 w-full accent-brand"
            />
          </div>

          <div>
            <h3 className="mb-3 font-medium text-slate-800">กำลังไฟ</h3>
            <div className="grid grid-cols-2 gap-2">
              {TIERS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => f.setWattageTier(tier)}
                  className={`rounded-sm border px-2 py-2 text-xs ${
                    f.wattageTier === tier ? "border-brand bg-brand-soft text-brand" : "border-slate-200 text-slate-700"
                  }`}
                >
                  {WATTAGE_TH[tier]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-medium text-slate-800">คุณสมบัติ</h3>
            <div className="space-y-3">
              {toggles.map((t) => (
                <label key={t.label} className="flex cursor-pointer items-center gap-2.5 text-slate-700">
                  <input type="checkbox" checked={t.checked} onChange={(e) => t.set(e.target.checked)} className="h-4 w-4 accent-brand" />
                  {t.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-4">
          <button type="button" onClick={f.resetAllFilters} className="h-10 rounded-sm border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">
            ล้างทั้งหมด
          </button>
          <button type="button" onClick={close} className="h-10 rounded-sm bg-brand text-sm text-white hover:bg-brand-dark">
            ดูสินค้า {f.filteredProducts.length} รายการ
          </button>
        </div>
      </aside>
    </div>
  );
}
