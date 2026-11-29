import { ShoppingCart, X, Truck } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD } from "../constants";
import { formatBaht } from "../pricing";
import type { CartAddOnField, CartCalculations, CartItem } from "../types";
import { useFlashPriceMap } from "../hooks/useFlashSale";
import CartItemRow from "./CartItemRow";
import CartSummary from "./CartSummary";

interface CartDrawerProps {
  cart: CartItem[];
  totalCartItems: number;
  cartCalculations: CartCalculations;
  onClose: () => void;
  onCheckout: () => void;
  removeCartItem: (productId: string) => void;
  updateCartQuantity: (productId: string, delta: number) => void;
  toggleCartAddOn: (productId: string, field: CartAddOnField) => void;
}

export default function CartDrawer({
  cart,
  totalCartItems,
  cartCalculations,
  onClose,
  onCheckout,
  removeCartItem,
  updateCartQuantity,
  toggleCartAddOn,
}: CartDrawerProps) {
  const flashPrices = useFlashPriceMap();
  const total = cartCalculations.finalTotal;
  const savingsTHB = cart.reduce(
    (s, i) => s + (i.product.originalPrice - (flashPrices[i.product.id] ?? i.product.price)) * i.quantity,
    0
  );
  const remainingTHB = Math.max(0, FREE_SHIPPING_THRESHOLD - cartCalculations.subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        aria-label="รถเข็นสินค้า"
        className="flex h-full w-full max-w-md flex-col bg-[#f5f5f5] shadow-2xl"
      >
        <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg text-brand">
            <ShoppingCart className="h-5 w-5" /> รถเข็น <span className="text-sm text-slate-500">({totalCartItems})</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="ปิดรถเข็น" className="flex h-9 w-9 items-center justify-center text-slate-500 hover:text-slate-900">
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="mt-2 flex items-center gap-2 bg-white px-4 py-2.5 text-xs text-slate-700">
            <Truck className="h-4 w-4 shrink-0 text-emerald-600" />
            {cartCalculations.shippingFee === 0 ? (
              <span>คุณได้รับสิทธิ์ <span className="text-emerald-600">ส่งฟรี</span> แล้ว</span>
            ) : (
              <span>ซื้อเพิ่มอีก <span className="text-brand">{formatBaht(remainingTHB)}</span> เพื่อรับสิทธิ์ส่งฟรี</span>
            )}
          </div>
        )}

        <div className="mt-2 flex-1 space-y-2 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-20 text-center">
              <ShoppingCart className="h-20 w-20 text-slate-300" />
              <p className="mt-4 text-sm text-slate-500">ยังไม่มีสินค้าในรถเข็น</p>
              <button type="button" onClick={onClose} className="mt-5 h-10 rounded-sm bg-brand px-8 text-sm text-white hover:bg-brand-dark">
                ไปช้อปปิ้งกันเลย
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <CartItemRow key={item.product.id} item={item} onRemove={removeCartItem}
                onQuantityChange={updateCartQuantity} onToggleAddOn={toggleCartAddOn} />
            ))
          )}
        </div>

        {cart.length > 0 && (
          <CartSummary totalCartItems={totalCartItems} total={total} savingsTHB={savingsTHB} onCheckout={onCheckout} />
        )}
      </aside>
    </div>
  );
}
