import { DEFAULT_MAX_PRICE } from "../constants";
import { formatBaht } from "../pricing";
import { CATEGORY_TH, WATTAGE_TH } from "../th";
import type { ProductFiltersApi } from "../types";
import FilterChip from "./ui/FilterChip";

interface ActiveFilterChipsProps {
  filters: ProductFiltersApi;
}

export default function ActiveFilterChips({ filters }: ActiveFilterChipsProps) {
  const f = filters;
  const chips: Array<{ key: string; label: string; clear: () => void }> = [];

  if (f.searchQuery.trim()) chips.push({ key: "q", label: `ค้นหา: ${f.searchQuery}`, clear: () => f.setSearchQuery("") });
  if (f.selectedCategory !== "All")
    chips.push({ key: "cat", label: CATEGORY_TH[f.selectedCategory], clear: () => f.setSelectedCategory("All") });
  if (f.minPrice > 0 || f.maxPrice < DEFAULT_MAX_PRICE)
    chips.push({
      key: "price",
      label: `${formatBaht(f.minPrice)} – ${formatBaht(f.maxPrice)}`,
      clear: () => {
        f.setMinPrice(0);
        f.setMaxPrice(DEFAULT_MAX_PRICE);
      },
    });
  if (f.wattageTier !== "All")
    chips.push({ key: "w", label: `กำลังไฟ ${WATTAGE_TH[f.wattageTier]}`, clear: () => f.setWattageTier("All") });
  if (f.onlyInverter) chips.push({ key: "inv", label: "อินเวอร์เตอร์", clear: () => f.setOnlyInverter(false) });
  if (f.onlyEnergyStar) chips.push({ key: "es", label: "ประหยัดไฟ", clear: () => f.setOnlyEnergyStar(false) });
  if (f.onlySmartWifi) chips.push({ key: "wifi", label: "เชื่อมต่อ Wi-Fi", clear: () => f.setOnlySmartWifi(false) });
  if (f.onlyUltraQuiet) chips.push({ key: "quiet", label: "เสียงเงียบ", clear: () => f.setOnlyUltraQuiet(false) });
  if (f.onlyWishlist) chips.push({ key: "fav", label: "เฉพาะที่ชอบ", clear: () => f.setOnlyWishlist(false) });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <FilterChip key={chip.key} label={chip.label} onClear={chip.clear} />
      ))}
      <button type="button" onClick={f.resetAllFilters} className="text-xs text-slate-500 underline hover:text-brand">
        ล้างทั้งหมด
      </button>
    </div>
  );
}
