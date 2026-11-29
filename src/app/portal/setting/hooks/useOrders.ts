import { useCallback, useEffect, useState } from "react";
import { formatOrderDate, orderInvoiceLinesTHB, PAYMENT_METHOD_LABELS_TH, type OrderView, type ShipmentStep, type TrackingView } from "@/lib/orderTypes";
import type { CustomerApplianceOrder, OrderLifecycleStatus } from "../types";

export type OrdersLoadState = "loading" | "ready" | "signed-out" | "error";

const STATUS_LABELS: Record<OrderView["status"], OrderLifecycleStatus> = {
  pending_verification: "Awaiting Verification",
  approved: "Processing",
  payment_issue: "Payment Issue",
};

const DELIVERY_SLOT_LABELS: Record<OrderView["status"], string> = {
  pending_verification: "รอฝ่ายขายตรวจสอบ • จะโทรนัดวันจัดส่ง",
  approved: "ตรวจสอบแล้ว • กำลังเตรียมสินค้าที่คลัง",
  payment_issue: "พักคำสั่งซื้อไว้ • ฝ่ายขายจะติดต่อกลับ",
};

const STEP_STATUS: Record<ShipmentStep, OrderLifecycleStatus> = {
  ordered: "Awaiting Verification",
  confirmed: "Processing",
  packed: "Packed",
  shipped: "In Transit",
  sorting: "In Transit",
  hub: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered & Installed",
};

function toCustomerOrder(order: OrderView): CustomerApplianceOrder {
  const { shipping, tracking } = order;
  const latest = tracking?.events[tracking.events.length - 1];
  return {
    tracking,
    id: order.orderNumber,
    orderRef: `#${order.orderNumber}`,
    purchaseDate: formatOrderDate(order.createdAt, "th-TH"),
    deliverySlot: tracking?.held
      ? DELIVERY_SLOT_LABELS.payment_issue
      : latest
        ? latest.title
        : DELIVERY_SLOT_LABELS[order.status],
    status: order.status === "payment_issue" || tracking?.held
      ? "Payment Issue"
      : tracking
        ? STEP_STATUS[tracking.status]
        : STATUS_LABELS[order.status],
    totalAmountTHB: order.pricing.total,
    paymentMethod: PAYMENT_METHOD_LABELS_TH[order.paymentMethod],
    shippingAddressSummary: `${shipping.fullName} • ${shipping.phone} • ${shipping.addressLine}, ${shipping.district}, ${shipping.province} ${shipping.postalCode}`,
    salesNote: order.salesNote,
    items: orderInvoiceLinesTHB(order).map((line) => ({
      productId: line.isService ? undefined : line.key,
      image: line.image,
      sku: line.sku,
      name: line.name,
      qty: line.quantity,
      priceTHB: line.unitPriceTHB,
      includesProInstall: line.key === "setup",
    })),
  };
}

/** Loads the signed-in customer's own orders from /api/orders. */
export function useOrders() {
  const [orders, setOrders] = useState<CustomerApplianceOrder[]>([]);
  const [loadState, setLoadState] = useState<OrdersLoadState>("loading");
  const [selectedOrderModal, setSelectedOrderModal] =
    useState<CustomerApplianceOrder | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  const reload = useCallback(async (quiet = false) => {
    if (!quiet) setLoadState("loading");
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      if (response.status === 401) {
        setOrders([]);
        setLoadState("signed-out");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { orders: OrderView[] };
      setOrders(data.orders.map(toCustomerOrder));
      setLoadState("ready");
    } catch {
      if (!quiet) setLoadState("error");
    }
  }, []);

  /** Puts fresh tracking (from the tracking modal) into the list. */
  const updateTracking = useCallback((orderNumber: string, tracking: TrackingView) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderNumber) return o;
        const latest = tracking.events[tracking.events.length - 1];
        return {
          ...o,
          tracking,
          status: tracking.held ? "Payment Issue" : STEP_STATUS[tracking.status],
          deliverySlot: tracking.held ? DELIVERY_SLOT_LABELS.payment_issue : latest.title,
        };
      })
    );
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
    // Parcels move on their own in simulation mode: refresh quietly.
    const poll = setInterval(() => void reload(true), 20_000);
    return () => clearInterval(poll);
  }, [reload]);

  const trackingOrder = orders.find((o) => o.id === trackingOrderId) ?? null;

  return {
    orders,
    loadState,
    reload,
    selectedOrderModal,
    setSelectedOrderModal,
    trackingOrder,
    setTrackingOrderId,
    updateTracking,
  };
}
