import { useCatalog } from "../catalogContext";
import { CATEGORY_TH } from "../th";
import { CATEGORY_ICONS as ICONS } from "../categoryIcons";
import type { CategoryType, ProductFiltersApi } from "../types";

interface CategoryNavProps {
  filters: ProductFiltersApi;
}

export default function CategoryNav({ filters }: CategoryNavProps) {
  const { selectedCategory, setSelectedCategory } = filters;
  const { products, categories } = useCatalog();
  // Category list comes from the `categories` collection; "ทั้งหมด" is added in front.
  const items: Array<{ label: CategoryType; name: string; count: number }> = [
    { label: "All", name: CATEGORY_TH.All, count: products.length },
    ...categories.map((c) => ({ label: c.slug, name: c.name || CATEGORY_TH[c.slug], count: c.count })),
  ];

  return (
    <nav aria-label="หมวดหมู่สินค้า" className="rounded-sm bg-white">
      <h2 className="border-b border-slate-100 px-5 py-4 text-base font-medium uppercase text-slate-500">หมวดหมู่</h2>
      <div className="grid grid-cols-3 sm:grid-cols-6">
        {items.map((cat) => {
          const Icon = ICONS[cat.label] ?? ICONS.All;
          const isActive = selectedCategory === cat.label;
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => setSelectedCategory(cat.label)}
              aria-pressed={isActive}
              className={`flex flex-col items-center gap-2 border-b border-r border-slate-100 px-2 py-4 text-center transition hover:shadow-[0_0_8px_rgba(0,0,0,0.08)] ${
                isActive ? "text-brand" : "text-slate-700"
              }`}
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full ${
                  isActive ? "bg-brand text-white" : "bg-brand-soft text-brand"
                }`}
              >
                <Icon className="h-7 w-7" />
              </span>
              <span className="text-[13px] leading-tight">
                {cat.name}
                <span className="block text-[11px] text-slate-400">{cat.count} รายการ</span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
