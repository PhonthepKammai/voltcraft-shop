"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CatalogLink from "./components/CatalogLink";
import type { ApplianceProduct } from "../storefront/types";
import BottomBar from "./components/BottomBar";
import FlagIssueModal from "./components/FlagIssueModal";
import OrdersTab from "./components/OrdersTab";
import RoleBanner from "./components/RoleBanner";
import SlipInspectorModal from "./components/SlipInspectorModal";
import TabSwitcher from "./components/TabSwitcher";
import TopBar from "./components/TopBar";
import Toast from "./components/ui/Toast";
import { useOrders } from "./hooks/useOrders";
import { useToast } from "./hooks/useToast";
import type { ActivePortalTab } from "./types";

export default function VoltCraftSalesPortalPage() {
  const [activeTab, setActiveTab] = useState<ActivePortalTab>("orders");
  const { toastMessage, showToast, dismissToast } = useToast();
  const ordersApi = useOrders(showToast);
  const router = useRouter();
  // The catalog comes from MongoDB (GET /api/products); editing is on /portal/admin.
  const [catalog, setCatalog] = useState<ApplianceProduct[] | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [catalogSearchQuery, setCatalogSearchQuery] = useState("");
  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { products?: ApplianceProduct[]; message?: string };
        if (!res.ok || !data.products) throw new Error(data.message || "โหลดสินค้าไม่สำเร็จ");
        setCatalog(data.products);
      })
      .catch((error: unknown) => setCatalogError(error instanceof Error ? error.message : "โหลดสินค้าไม่สำเร็จ"));
  }, []);
  const openNewApplianceSheet = () => router.push("/portal/admin");
  const q = catalogSearchQuery.trim().toLowerCase();
  const shownCatalog = catalog && q
    ? catalog.filter((p) => [p.id, p.name, p.modelCode, p.category].some((v) => v.toLowerCase().includes(q)))
    : catalog;

  const { orderCounts, orderSearchQuery, setOrderSearchQuery } = ordersApi;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans selection:bg-amber-500 selection:text-slate-950 pb-28">
      {/* A. Sticky top app bar + tab switcher */}
      <div className="sticky top-0 z-40 shadow-md">
        <TopBar
          orderCounts={orderCounts}
          onViewPending={() => {
            setActiveTab("orders");
            ordersApi.setOrderFilter("Pending Verification");
          }}
        />
        <TabSwitcher
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          orderCounts={orderCounts}
          catalogCount={catalog?.length ?? 0}
          onNewAppliance={openNewApplianceSheet}
        />
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 pt-4">
        <RoleBanner />
        {activeTab === "orders" && <OrdersTab ordersApi={ordersApi} />}
        {activeTab === "catalog" && <CatalogLink products={shownCatalog} error={catalogError} />}
      </main>

      {/* B. Mobile bottom action bar */}
      <BottomBar
        activeTab={activeTab}
        orderCounts={orderCounts}
        orderSearchQuery={orderSearchQuery}
        setOrderSearchQuery={setOrderSearchQuery}
        catalogSearchQuery={catalogSearchQuery}
        setCatalogSearchQuery={setCatalogSearchQuery}
        onNewAppliance={openNewApplianceSheet}
      />

      {/* Modals & sheets */}


      {ordersApi.inspectingSlipOrder && (
        <SlipInspectorModal
          inspectingSlipOrder={ordersApi.inspectingSlipOrder}
          onClose={() => ordersApi.setInspectingSlipOrder(null)}
          onApprove={ordersApi.handleApproveOrderToWarehouse}
        />
      )}

      {ordersApi.flaggingOrder && (
        <FlagIssueModal
          flaggingOrder={ordersApi.flaggingOrder}
          flagIssueReason={ordersApi.flagIssueReason}
          setFlagIssueReason={ordersApi.setFlagIssueReason}
          onClose={() => ordersApi.setFlaggingOrder(null)}
          onConfirm={ordersApi.handleConfirmFlagPaymentIssue}
        />
      )}


      <Toast toastMessage={toastMessage} onDismiss={dismissToast} />
    </div>
  );
}
