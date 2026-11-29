import React, { useEffect, useMemo, useRef, useState } from "react";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/orderTypes";
import { FLASH_PER_ORDER_LIMIT } from "../flashSale";
import { calculateCartTotals } from "../pricing";
import type {
  ApplianceProduct,
  CartAddOnField,
  CartCalculations,
  CartItem,
} from "../types";

const CART_STORAGE_KEY = "voltcraft_cart_v1";

type StoredCartLine = {
  productId: string;
  quantity: number;
  addOnInstallation: boolean;
  addOnHaulAway: boolean;
};

function readStoredLines(): StoredCartLine[] | null {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return null;
    const lines = JSON.parse(raw) as StoredCartLine[];
    return Array.isArray(lines) ? lines : null;
  } catch {
    return null;
  }
}

/** Rebuilds the cart from storage using the current catalog from MongoDB (never stored prices). */
function readStoredCart(products: ApplianceProduct[]): CartItem[] | null {
  const lines = readStoredLines();
  if (!lines) return null;
  return lines.flatMap((line) => {
    const product = products.find((p) => p.id === line?.productId);
    const quantity = Math.min(MAX_QUANTITY_PER_ITEM, Math.floor(Number(line?.quantity)));
    if (!product || !(quantity > 0)) return [];
    return [
      {
        product,
        quantity,
        addOnInstallation: Boolean(line.addOnInstallation),
        addOnHaulAway: Boolean(line.addOnHaulAway),
      },
    ];
  });
}

/** Number of items in the saved cart (for the header on non-shop pages). */
export function readStoredCartCount(): number {
  return (readStoredLines() ?? []).reduce((sum, line) => {
    const quantity = Math.floor(Number(line?.quantity));
    return sum + (quantity > 0 ? Math.min(MAX_QUANTITY_PER_ITEM, quantity) : 0);
  }, 0);
}

/**
 * @param flashPrices productId -> flash price for the running Flash Sale round.
 *   Those items use the flash price and are limited to FLASH_PER_ORDER_LIMIT units.
 */
export function useCart(
  triggerToast: (msg: string) => void,
  flashPrices: Record<string, number> = {},
  products: ApplianceProduct[] = []
) {
  const maxFor = (productId: string) => (productId in flashPrices ? FLASH_PER_ORDER_LIMIT : MAX_QUANTITY_PER_ITEM);
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartRestored = useRef(false);

  // Restore the saved cart after mount (so it survives the sign-in redirect),
  // then keep it saved whenever it changes.
  useEffect(() => {
    if (!cartRestored.current) {
      cartRestored.current = true;
      const stored = readStoredCart(products);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage after hydration
      if (stored) setCart(stored);
      return;
    }
    try {
      const lines: StoredCartLine[] = cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        addOnInstallation: item.addOnInstallation,
        addOnHaulAway: item.addOnHaulAway,
      }));
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be unavailable (private mode); the cart still works in memory.
    }
  }, [cart]);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [addedSuccessId, setAddedSuccessId] = useState<string | null>(null);

  // Add to Cart with Tactile Loading State
  const handleAddToCart = (
    product: ApplianceProduct,
    withInstall = false,
    withHaulAway = false,
    e?: React.MouseEvent,
    quantity = 1
  ) => {
    if (e) e.stopPropagation();
    if (!product.inStock) {
      triggerToast("สินค้านี้หมดชั่วคราว");
      return;
    }
    const existing = cart.find((item) => item.product.id === product.id);
    if (existing && existing.quantity >= maxFor(product.id)) {
      triggerToast(
        product.id in flashPrices
          ? `สินค้า Flash Sale จำกัด ${FLASH_PER_ORDER_LIMIT} ชิ้นต่อคำสั่งซื้อ`
          : `สั่งได้สูงสุด ${MAX_QUANTITY_PER_ITEM} ชิ้นต่อสินค้า`
      );
      return;
    }
    setAddingProductId(product.id);

    setTimeout(() => {
      setCart((prev) => {
        const existingIndex = prev.findIndex((item) => item.product.id === product.id);
        if (existingIndex > -1) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: Math.min(maxFor(product.id), updated[existingIndex].quantity + quantity),
            addOnInstallation: updated[existingIndex].addOnInstallation || withInstall,
            addOnHaulAway: updated[existingIndex].addOnHaulAway || withHaulAway,
          };
          return updated;
        }
        return [
          ...prev,
          {
            product,
            quantity: Math.min(maxFor(product.id), Math.max(1, quantity)),
            addOnInstallation: withInstall,
            addOnHaulAway: withHaulAway,
          },
        ];
      });

      setAddingProductId(null);
      setAddedSuccessId(product.id);
      triggerToast("เพิ่มสินค้าลงในรถเข็นแล้ว");

      setTimeout(() => {
        setAddedSuccessId((curr) => (curr === product.id ? null : curr));
      }, 1400);
    }, 280);
  };

  // Cart Operations
  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? {
                ...item,
                quantity: Math.min(maxFor(productId), Math.max(0, item.quantity + delta)),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const toggleCartAddOn = (
    productId: string,
    field: CartAddOnField
  ) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, [field]: !item[field] } : item
      )
    );
  };

  // Cart Calculations
  const totalCartItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const flashKey = JSON.stringify(flashPrices);
  const cartCalculations = useMemo<CartCalculations>(
    () =>
      calculateCartTotals(
        cart.map((item) => ({
          price: flashPrices[item.product.id] ?? item.product.price,
          originalPrice: item.product.originalPrice,
          quantity: item.quantity,
          addOnInstallation: item.addOnInstallation,
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- flashPrices is rebuilt each render; key on its content
    [cart, flashKey]
  );

  return {
    cart,
    setCart,
    addingProductId,
    addedSuccessId,
    handleAddToCart,
    updateCartQuantity,
    removeCartItem,
    toggleCartAddOn,
    totalCartItems,
    cartCalculations,
  };
}
