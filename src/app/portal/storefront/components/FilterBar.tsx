import { SlidersHorizontal } from "lucide-react";
import { SORT_TH } from "../th";
import type { ProductFiltersApi, SortOption } from "../types";
import ActiveFilterChips from "./ActiveFilterChips";

interface FilterBarProps {
  filters: ProductFiltersApi;
}

/** Marketplace-style sort bar with quick filters. */
export default function FilterBar({ filters }: FilterBarProps) {
  const { setIsFilterDrawerOpen, activeFilterCount, sortBy, setSortBy, filteredProducts, onlyInverter, setOnlyInverter, onlyEnergyStar, setOnlyEnergyStar } = filters;

  const sortButton = (option: SortOption) => (
    <button
      key={option}
      type="button"
      onClick={() => setSortBy(option)}
      className={`h-9 shrink-0 rounded-sm px-4 text-sm shadow-sm ${
        sortBy === option ? "bg-brand text-white" : "bg-white text-slate-800 hover:bg-slate-50"
      }`}
    >
      {SORT_TH[option]}
    </button>
  );

  return (
    <section id="products" aria-label="เรียงและกรองสินค้า" className="scroll-mt-40 space-y-2">
      <div className="flex flex-wrap items-center gap-2 rounded-sm bg-[#ededed] px-3 py-2.5 sm:px-5">
        <span className="mr-1 hidden text-sm text-slate-600 sm:inline">เรียงโดย</span>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {sortButton("featured")}
          {sortButton("rating-desc")}
          <select
            value={sortBy === "price-asc" || sortBy === "price-desc" ? sortBy : ""}
            onChange={(e) => e.target.value && setSortBy(e.target.value as SortOption)}
            aria-label="เรียงตามราคา"
            className={`h-9 shrink-0 rounded-sm border-0 px-3 text-sm shadow-sm outline-none ${
              sortBy.startsWith("price") ? "text-brand" : "text-slate-800"
            } bg-white`}
          >
            <option value="">ราคา</option>
            <option value="price-asc">{SORT_TH["price-asc"]}</option>
            <option value="price-desc">{SORT_TH["price-desc"]}</option>
          </select>
          <button
            type="button"
            onClick={() => setOnlyInverter(!onlyInverter)}
            className={`h-9 shrink-0 rounded-sm border px-3 text-sm ${
              onlyInverter ? "border-brand bg-brand-soft text-brand" : "border-transparent bg-white text-slate-800 shadow-sm"
            }`}
          >
            อินเวอร์เตอร์
          </button>
          <button
            type="button"
            onClick={() => setOnlyEnergyStar(!onlyEnergyStar)}
            className={`h-9 shrink-0 rounded-sm border px-3 text-sm ${
              onlyEnergyStar ? "border-brand bg-brand-soft text-brand" : "border-transparent bg-white text-slate-800 shadow-sm"
            }`}
          >
            ประหยัดไฟ
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsFilterDrawerOpen(true)}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-white px-3 text-sm text-slate-800 shadow-sm hover:text-brand"
        >
          <SlidersHorizontal className="h-4 w-4" />
          ตัวกรอง{activeFilterCount > 0 && <span className="text-brand">({activeFilterCount})</span>}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <ActiveFilterChips filters={filters} />
        <span className="text-xs text-slate-500">พบสินค้า {filteredProducts.length} รายการ</span>
      </div>
    </section>
  );
}
