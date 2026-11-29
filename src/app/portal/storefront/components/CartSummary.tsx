import { formatBaht } from "../pricing";

interface CartSummaryProps {
  totalCartItems: number;
  total: number;
  savingsTHB: number;
  onCheckout: () => void;
}

export default function CartSummary({ totalCartItems, total, savingsTHB, onCheckout }: CartSummaryProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-2px_6px_rgba(0,0,0,0.04)]">
      <div className="min-w-0 text-right">
        <p className="text-sm text-slate-700">
          รวม ({totalCartItems} สินค้า): <span className="text-xl font-medium text-brand">{formatBaht(total)}</span>
        </p>
        {savingsTHB > 0 && <p className="text-xs text-slate-500">ประหยัด <span className="text-brand">{formatBaht(savingsTHB)}</span></p>}
      </div>
      <button
        type="button"
        onClick={onCheckout}
        className="h-11 shrink-0 rounded-sm bg-brand px-8 text-sm text-white hover:bg-brand-dark"
      >
        สั่งสินค้า
      </button>
    </div>
  );
}
