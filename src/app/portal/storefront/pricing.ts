// Pure cart pricing (all amounts in baht) shared by the storefront (display)
// and the order API (authoritative). The server always recomputes with prices
// read from the `products` collection.
import { FREE_SHIPPING_THRESHOLD, INSTALLATION_FEE, SHIPPING_FEE } from "./constants";
import type { CartCalculations } from "./types";

export interface PricingLine {
  price: number;
  originalPrice: number;
  quantity: number;
  addOnInstallation: boolean;
}

export function calculateCartTotals(lines: PricingLine[]): CartCalculations {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const originalSubtotal = lines.reduce((sum, l) => sum + l.originalPrice * l.quantity, 0);
  const installCount = lines.reduce((sum, l) => sum + (l.addOnInstallation ? l.quantity : 0), 0);
  const addOns = installCount * INSTALLATION_FEE;
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const finalTotal = subtotal + addOns + shippingFee;

  return {
    subtotal,
    installCount,
    addOns,
    shippingFee,
    finalTotal,
    totalSavings: Math.max(0, originalSubtotal - subtotal),
    freeShippingProgress: Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)),
  };
}

export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}
