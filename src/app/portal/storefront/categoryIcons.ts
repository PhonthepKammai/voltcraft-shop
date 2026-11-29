import { LayoutGrid, AirVent, Refrigerator, Sparkles, CookingPot, Wind } from "lucide-react";
import type { CategoryType } from "./types";

export const CATEGORY_ICONS: Record<CategoryType, typeof LayoutGrid> = {
  All: LayoutGrid,
  "Climate Control": AirVent,
  Refrigeration: Refrigerator,
  "Smart Cleaning": Sparkles,
  "Kitchen Tech": CookingPot,
  "Air Quality": Wind,
};
