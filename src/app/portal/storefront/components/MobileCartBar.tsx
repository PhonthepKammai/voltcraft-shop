import { ShoppingCart } from "lucide-react";
import { formatBaht } from "../pricing";
import type { CartCalculations } from "../types";

interface MobileCartBarProps {
  totalCartItems: number;
  cartCalculations: CartCalculations;
  onOpenCart: () => void;
}

export default function MobileCartBar({ totalCartItems, cartCalculations, onOpenCart }: MobileCartBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 shadow-[0_-2px_6px_rgba(0,0,0,0.06)] sm:hidden">
      <span className="flex items-center gap-2 text-sm text-slate-700">
        <ShoppingCart className="h-5 w-5 text-brand" />
        {totalCartItems} ชิ้น • <span className="text-brand">{formatBaht(cartCalculations.subtotal)}</span>
      </span>
      <button type="button" onClick={onOpenCart} className="h-10 rounded-sm bg-brand px-6 text-sm text-white">
        ดูรถเข็น
      </button>
    </div>
  );
}
