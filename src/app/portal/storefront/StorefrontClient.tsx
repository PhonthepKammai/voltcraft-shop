"use client";

import { useEffect, useState } from "react";
import type { OrderView } from "@/lib/orderTypes";
import CartDrawer from "./components/CartDrawer";
import CategoryNav from "./components/CategoryNav";
import CheckoutModal from "./components/CheckoutModal";
import CheckoutSuccessModal from "./components/CheckoutSuccessModal";
import FilterBar from "./components/FilterBar";
import FlashSaleSection from "./components/FlashSaleSection";
import VoucherSection from "./components/VoucherSection";
import FilterDrawer from "./components/FilterDrawer";
import FooterAssurance from "./components/FooterAssurance";
import Header from "./components/Header";
import HeroBanner from "./components/HeroBanner";
import MobileCartBar from "./components/MobileCartBar";
import ProductGrid from "./components/ProductGrid";
import QuickViewModal from "./components/QuickViewModal";
import Toast from "./components/ui/Toast";
import { useCart } from "./hooks/useCart";
import { useCoupons } from "./hooks/useCoupons";
import { FlashSaleContext, useFlashSaleData } from "./hooks/useFlashSale";
import { useProductFilters } from "./hooks/useProductFilters";
import { useReviewSummary } from "./hooks/useReviewSummary";
import { combinedRating } from "./reviews";
import { useSession } from "./hooks/useSession";
import { useToast } from "./hooks/useToast";
import { useWishlist } from "./hooks/useWishlist";
import type { ApplianceProduct } from "./types";
import { CatalogContext, type Catalog } from "./catalogContext";
import type { FlashRound } from "./flashSale";

interface StorefrontClientProps extends Catalog {
  /** Flash Sale rounds computed on the server from the same products. */
  initialFlash: { current: FlashRound; next: FlashRound; serverTime: string };
  /** True when MongoDB could not be read; the page shows a notice instead of products. */
  dbError: boolean;
}

export default function StorefrontClient({ products, categories, initialFlash, dbError }: StorefrontClientProps) {
  const { toastMessage, triggerToast } = useToast(1800);
  const { wishlistIds, toggleWishlist } = useWishlist(triggerToast);
  const filters = useProductFilters(wishlistIds, products);
  const session = useSession();
  const reviewSummary = useReviewSummary();
  const flashSale = useFlashSaleData(initialFlash);
  const coupons = useCoupons();
  const flashPrices = Object.fromEntries(flashSale.current.items.map((i) => [i.productId, i.flashPrice]));
  const {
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
  } = useCart(triggerToast, flashPrices, products);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ApplianceProduct | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderView | null>(null);

  // Coming back from sign-in with ?checkout=1 reopens checkout (the cart is restored from storage).
  useEffect(() => {
    // Also: ?q= (search from other pages) and ?cart=1 (cart icon on other pages).
    const url = new URL(window.location.href);
    const q = url.searchParams.get("q");
    const openCheckout = url.searchParams.get("checkout") === "1";
    const openCart = url.searchParams.get("cart") === "1";
    if (!q && !openCheckout && !openCart) return;
    ["q", "checkout", "cart"].forEach((k) => url.searchParams.delete(k));
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    if (q) filters.setSearchQuery(q);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to one-time URL flags after hydration
    if (openCheckout) setIsCheckoutOpen(true);
    else if (openCart) setIsCartOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  return (
    <CatalogContext.Provider value={{ products, categories }}>
    <FlashSaleContext.Provider value={flashSale}>
    <div className="min-h-screen bg-[#f5f5f5] pb-16 text-slate-900 sm:pb-0">
      <div className="sticky top-0 z-40 shadow-sm">
        <Header
          filters={filters}
          wishlistCount={wishlistIds.length}
          totalCartItems={totalCartItems}
          onOpenCart={() => setIsCartOpen(true)}
          user={session.user}
          isSessionLoading={session.isLoading}
          onSignOut={async () => {
            await session.signOut();
            triggerToast("ออกจากระบบแล้ว");
          }}
        />
      </div>

      <main className="mx-auto max-w-6xl space-y-4 px-2 py-4 sm:px-4">
        {dbError && (
          <p role="alert" className="rounded-sm border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-brand-dark">
            โหลดรายการสินค้าจากฐานข้อมูลไม่สำเร็จ กรุณาตรวจการเชื่อมต่อ MongoDB แล้วรีเฟรชหน้านี้
          </p>
        )}
        {!dbError && products.length === 0 && (
          <p role="status" className="rounded-sm bg-white px-4 py-3 text-sm text-slate-600">
            ยังไม่มีสินค้าในฐานข้อมูล — รัน <code className="font-mono">npm run seed</code> หรือเพิ่มสินค้าที่หน้าแอดมิน
          </p>
        )}
        <HeroBanner />
        <FlashSaleSection sale={flashSale} onQuickView={setQuickViewProduct} />
        <VoucherSection coupons={coupons} onMessage={triggerToast} />
        <CategoryNav filters={filters} />
        <FilterBar filters={filters} />
        <ProductGrid
          products={filters.filteredProducts}
          wishlistIds={wishlistIds}
          addingProductId={addingProductId}
          addedSuccessId={addedSuccessId}
          reviewSummary={reviewSummary.summary}
          onResetFilters={filters.resetAllFilters}
          onQuickView={setQuickViewProduct}
          onToggleWishlist={toggleWishlist}
          onAddToCart={handleAddToCart}
        />
      </main>

      <FooterAssurance />

      {filters.isFilterDrawerOpen && <FilterDrawer filters={filters} />}

      {isCartOpen && (
        <CartDrawer
          cart={cart}
          totalCartItems={totalCartItems}
          cartCalculations={cartCalculations}
          onClose={() => setIsCartOpen(false)}
          onCheckout={() => {
            setIsCartOpen(false);
            setIsCheckoutOpen(true);
          }}
          removeCartItem={removeCartItem}
          updateCartQuantity={updateCartQuantity}
          toggleCartAddOn={toggleCartAddOn}
        />
      )}

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
          onOpenCart={() => setIsCartOpen(true)}
          onAddToCart={handleAddToCart}
          rating={combinedRating(quickViewProduct, reviewSummary.summary[quickViewProduct.id])}
          onReviewSaved={() => void reviewSummary.reload()}
        />
      )}

      {/* Checkout: delivery details, then server-side order creation */}
      {isCheckoutOpen && (
        <CheckoutModal
          cart={cart}
          cartCalculations={cartCalculations}
          coupons={coupons}
          onClose={() => setIsCheckoutOpen(false)}
          onSuccess={(order) => {
            setIsCheckoutOpen(false);
            setCart([]);
            setPlacedOrder(order);
            void coupons.reload();
          }}
        />
      )}

      {placedOrder && (
        <CheckoutSuccessModal order={placedOrder} onClose={() => setPlacedOrder(null)} onComplete={() => setPlacedOrder(null)} />
      )}

      <Toast message={toastMessage} />
      {totalCartItems > 0 && !isCartOpen && !isCheckoutOpen && (
        <MobileCartBar totalCartItems={totalCartItems} cartCalculations={cartCalculations} onOpenCart={() => setIsCartOpen(true)} />
      )}
    </div>
    </FlashSaleContext.Provider>
    </CatalogContext.Provider>
  );
}
