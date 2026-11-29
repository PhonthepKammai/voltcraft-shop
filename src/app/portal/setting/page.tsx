"use client";

import { useEffect, useState } from "react";
import FooterAssurance from "../storefront/components/FooterAssurance";
import Header from "../storefront/components/Header";
import { readStoredCartCount } from "../storefront/hooks/useCart";
import { useSession } from "../storefront/hooks/useSession";
import AccountSidebar from "./components/AccountSidebar";
import OrderInvoiceModal from "./components/OrderInvoiceModal";
import OrdersTab from "./components/OrdersTab";
import TrackingModal from "./components/TrackingModal";
import Toast from "./components/ui/Toast";
import AddressesTab from "./account/AddressesTab";
import PasswordTab from "./account/PasswordTab";
import ProfileTab from "./account/ProfileTab";
import { StateNotice } from "./account/ui";
import { useAccount } from "./account/useAccount";
import WarrantiesTab from "./account/WarrantiesTab";
import { useOrders } from "./hooks/useOrders";
import { useToast } from "./hooks/useToast";
import type { ProfileTabId } from "./types";

const TABS: ProfileTabId[] = ["personal", "addresses", "orders", "warranties", "security"];

export default function VoltCraftProfileSettingsPage() {
  // "My purchases" is the default view of the account page.
  const [activeTab, setActiveTab] = useState<ProfileTabId>("orders");
  const [cartCount, setCartCount] = useState(0);
  const session = useSession();

  // Deep links such as /portal/setting?tab=orders, and the saved cart count for the header.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab") as ProfileTabId | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL / storage after hydration
    if (tab && TABS.includes(tab)) setActiveTab(tab);
    setCartCount(readStoredCartCount());
  }, []);

  const changeTab = (tab: ProfileTabId) => {
    setActiveTab(tab);
    window.history.replaceState(null, "", `?tab=${tab}`);
  };

  const { toast, triggerToast } = useToast();
  // Profile, addresses and password come from MongoDB via /api/account.
  const accountApi = useAccount();
  const { account } = accountApi;
  const ordersApi = useOrders();
  const { setTrackingOrderId } = ordersApi;

  // ?track=<orderNumber> opens the tracking screen (link from the order success screen).
  useEffect(() => {
    const track = new URLSearchParams(window.location.search).get("track");
    if (track) setTrackingOrderId(track);
  }, [setTrackingOrderId]);

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-slate-900">
      <div className="sticky top-0 z-40 shadow-sm">
        <Header
          totalCartItems={cartCount}
          onOpenCart={() => (window.location.href = "/?cart=1")}
          user={session.user}
          isSessionLoading={session.isLoading}
          onSignOut={async () => {
            await session.signOut();
            window.location.href = "/";
          }}
        />
      </div>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-2 py-5 sm:px-4 md:flex-row md:gap-6">
        <AccountSidebar user={session.user} activeTab={activeTab} setActiveTab={changeTab} />

        <div className="min-w-0 flex-1">
          {(activeTab === "personal" || activeTab === "addresses" || activeTab === "security") &&
            (account ? (
              <>
                {activeTab === "personal" && <ProfileTab account={account} api={accountApi} />}
                {activeTab === "addresses" && <AddressesTab account={account} api={accountApi} />}
                {activeTab === "security" && <PasswordTab account={account} api={accountApi} />}
              </>
            ) : (
              <StateNotice state={accountApi.state === "ready" ? "loading" : accountApi.state} onRetry={() => void accountApi.reload()} />
            ))}

          {activeTab === "orders" && (
            <OrdersTab
              orders={ordersApi.orders}
              loadState={ordersApi.loadState}
              onRetry={() => void ordersApi.reload()}
              onTrack={ordersApi.setTrackingOrderId}
              setSelectedOrderModal={ordersApi.setSelectedOrderModal}
            />
          )}

          {activeTab === "warranties" && <WarrantiesTab />}
        </div>
      </main>

      {/* Modals */}
      {ordersApi.trackingOrder && (
        <TrackingModal
          order={ordersApi.trackingOrder}
          onClose={() => ordersApi.setTrackingOrderId(null)}
          onUpdate={ordersApi.updateTracking}
        />
      )}

      {ordersApi.selectedOrderModal && (
        <OrderInvoiceModal
          selectedOrderModal={ordersApi.selectedOrderModal}
          setSelectedOrderModal={ordersApi.setSelectedOrderModal}
          triggerToast={triggerToast}
        />
      )}

      <FooterAssurance />
      <Toast toast={toast} />
    </div>
  );
}
