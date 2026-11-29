// Thai labels for the storefront UI (categories, sorting, badges).
// Product names/descriptions come from MongoDB.
import type { ApplianceProduct, CategoryType, SortOption, WattageTier } from "./types";

export const CATEGORY_TH: Record<CategoryType, string> = {
  All: "ทั้งหมด",
  "Climate Control": "เครื่องปรับอากาศ",
  Refrigeration: "ตู้เย็น",
  "Smart Cleaning": "เครื่องทำความสะอาด",
  "Kitchen Tech": "เครื่องใช้ในครัว",
  "Air Quality": "เครื่องฟอกอากาศ",
};

export const SORT_TH: Record<SortOption, string> = {
  featured: "ยอดนิยม",
  "rating-desc": "คะแนนสูงสุด",
  "price-asc": "ราคา: น้อยไปมาก",
  "price-desc": "ราคา: มากไปน้อย",
};

export const WATTAGE_TH: Record<WattageTier, string> = {
  All: "ทั้งหมด",
  "Low (<500W)": "ต่ำ (ต่ำกว่า 500W)",
  "Medium (500W-1500W)": "กลาง (500–1,500W)",
  "High (>1500W)": "สูง (มากกว่า 1,500W)",
};

const SERVICE_TH: Record<string, string> = {
  "Free Install": "ติดตั้งฟรี",
  "2-Yr Care Pack": "ดูแล 2 ปี",
  "Direct Warranty": "รับประกันศูนย์",
  "HEPA Included": "แถมไส้กรอง HEPA",
};

/** Product names and descriptions are stored in Thai in MongoDB. */
export function productNameTH(p: Pick<ApplianceProduct, "name">) {
  return p.name;
}

export function productDescriptionTH(p: Pick<ApplianceProduct, "description">) {
  return p.description;
}

export function serviceBadgeTH(label: string) {
  return SERVICE_TH[label] ?? label;
}

export function discountPercent(p: Pick<ApplianceProduct, "price" | "originalPrice">) {
  if (!p.originalPrice || p.originalPrice <= p.price) return 0;
  return Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
}
