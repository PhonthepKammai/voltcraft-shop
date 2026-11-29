import { useCallback, useEffect, useMemo, useState } from "react";
import { formatOrderDate, orderInvoiceLinesTHB, PAYMENT_METHOD_LABELS, type OrderView } from "@/lib/orderTypes";
import type { OrderCounts, OrderFilterType, OrderStatus, SalesOrder, ShowToast } from "../types";
import { formatTHB } from "../utils";

export type SalesOrdersLoadState = "loading" | "ready" | "signed-out" | "forbidden" | "error";

const STATUS_LABELS: Record<OrderView["status"], OrderStatus> = {
  pending_verification: "Pending Verification",
  approved: "Approved",
  payment_issue: "Payment Issue",
};

function toSalesOrder(order: OrderView): SalesOrder {
  const { shipping, pricing } = order;
  const notes = [
    shipping.note,
    `Customer account: ${order.customerName} (${order.customerEmail})`,
    pricing.installCount > 0 ? `Pro installation for ${pricing.installCount} unit(s)` : undefined,
    order.items.some((i) => i.addOnHaulAway) ? "Old appliance haul-away requested" : undefined,
    pricing.discount > 0 ? `Coupon ${pricing.couponCode ?? ""}: -฿${pricing.discount.toLocaleString()}` : undefined,
    order.items.some((i) => i.flashRoundId) ? "Contains Flash Sale items (flash price applied)" : undefined,
    `Order total ฿${pricing.total.toLocaleString()} (server-calculated)`,
    order.tracking
      ? `Shipment ${order.tracking.trackingNo}: ${order.tracking.events.at(-1)?.title ?? ""}${order.tracking.held ? " (on hold)" : ""}`
      : undefined,
  ].filter((n): n is string => Boolean(n));

  return {
    id: order.orderNumber,
    orderRef: `#${order.orderNumber}`,
    timestamp: formatOrderDate(order.createdAt),
    customerName: shipping.fullName,
    customerPhone: shipping.phone,
    deliveryAddress: `${shipping.addressLine}, ${shipping.district}, ${shipping.province} ${shipping.postalCode}`,
    deliveryNotes: notes,
    items: orderInvoiceLinesTHB(order).map((line) => ({
      id: `${order.orderNumber}-${line.key}`,
      sku: line.sku,
      name: line.name,
      quantity: line.quantity,
      unitPriceTHB: line.unitPriceTHB,
      thumbnail: line.image ?? "",
      isServiceAddOn: line.isService,
    })),
    totalAmountTHB: pricing.total,
    paymentMethod: PAYMENT_METHOD_LABELS[order.paymentMethod],
    paymentReference: order.orderNumber,
    slipBankName: order.paymentMethod === "cod" ? "Collect on delivery" : "No slip uploaded yet",
    slipTransferredTime: "-",
    slipImageUrl: "",
    status: STATUS_LABELS[order.status],
    warehouseQueueTag: order.status === "approved" ? "Ready to Pick" : undefined,
    salesIssueNote: order.salesNote,
    verifiedBy: order.verifiedBy,
  };
}

export function useOrders(showToast: ShowToast) {
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [loadState, setLoadState] = useState<SalesOrdersLoadState>("loading");
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<OrderFilterType>("All");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [inspectingSlipOrder, setInspectingSlipOrder] = useState<SalesOrder | null>(
    null
  );
  const [flaggingOrder, setFlaggingOrder] = useState<SalesOrder | null>(null);
  const [flagIssueReason, setFlagIssueReason] = useState(
    "Slip transfer amount mismatch or unreadable bank reference ID. Contacted customer via phone."
  );

  const reload = useCallback(async () => {
    setLoadState("loading");
    try {
      const response = await fetch("/api/orders?scope=all", { cache: "no-store" });
      if (response.status === 401) return setLoadState("signed-out");
      if (response.status === 403) return setLoadState("forbidden");
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { orders: OrderView[] };
      setOrders(data.orders.map(toSalesOrder));
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
  }, [reload]);

  /** Sends a status change to the server and replaces the order with the saved version. */
  const updateOrder = async (
    order: SalesOrder,
    body: { action: "approve" } | { action: "flag"; note: string }
  ): Promise<SalesOrder | null> => {
    setSavingOrderId(order.id);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as { order?: OrderView; message?: string };
      if (!response.ok || !data.order) {
        showToast("Could not update order", data.message ?? "Please try again.", "danger");
        return null;
      }
      const saved = toSalesOrder(data.order);
      setOrders((prev) => prev.map((o) => (o.id === saved.id ? saved : o)));
      return saved;
    } catch {
      showToast("Could not update order", "Network error. Please try again.", "danger");
      return null;
    } finally {
      setSavingOrderId(null);
    }
  };

  const orderCounts = useMemo<OrderCounts>(() => {
    const pending = orders.filter((o) => o.status === "Pending Verification").length;
    const approved = orders.filter((o) => o.status === "Approved").length;
    const issue = orders.filter((o) => o.status === "Payment Issue").length;
    const approvedRevenueTHB = orders
      .filter((o) => o.status === "Approved")
      .reduce((acc, o) => acc + o.totalAmountTHB, 0);

    return {
      all: orders.length,
      pending,
      approved,
      issue,
      approvedRevenueTHB,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderFilter !== "All" && order.status !== orderFilter) {
        return false;
      }
      if (orderSearchQuery.trim() !== "") {
        const q = orderSearchQuery.toLowerCase();
        const matchRef = order.orderRef.toLowerCase().includes(q);
        const matchCustomer = order.customerName.toLowerCase().includes(q);
        const matchPhone = order.customerPhone.toLowerCase().includes(q);
        const matchAddress = order.deliveryAddress.toLowerCase().includes(q);
        const matchItems = order.items.some(
          (i) =>
            i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
        );
        if (
          !matchRef &&
          !matchCustomer &&
          !matchPhone &&
          !matchAddress &&
          !matchItems
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, orderFilter, orderSearchQuery]);

  const handleApproveOrderToWarehouse = async (order: SalesOrder) => {
    if (savingOrderId) return;
    const saved = await updateOrder(order, { action: "approve" });
    if (!saved) return;
    showToast(
      `Order ${order.orderRef} Approved & Routed to Warehouse`,
      `Status set to "Ready to Pick" • Total ${formatTHB(order.totalAmountTHB)} verified.`,
      "success"
    );
    if (inspectingSlipOrder?.id === order.id) {
      setInspectingSlipOrder(null);
    }
  };

  const openFlagModal = (order: SalesOrder) => {
    setFlaggingOrder(order);
    setFlagIssueReason(
      order.salesIssueNote ||
        "Transfer slip verification issue — requested customer confirmation via phone."
    );
  };

  const handleConfirmFlagPaymentIssue = async () => {
    if (!flaggingOrder || savingOrderId) return;
    const note =
      flagIssueReason.trim() || "Payment verification hold — awaiting customer confirmation.";
    const saved = await updateOrder(flaggingOrder, { action: "flag", note });
    if (!saved) return;
    showToast(
      `Order ${flaggingOrder.orderRef} Flagged for Payment/Contact Issue`,
      `Hold note logged for ${flaggingOrder.customerName} (${flaggingOrder.customerPhone}).`,
      "warning"
    );
    setFlaggingOrder(null);
  };

  return {
    orders,
    loadState,
    reload,
    savingOrderId,
    orderFilter,
    setOrderFilter,
    orderSearchQuery,
    setOrderSearchQuery,
    inspectingSlipOrder,
    setInspectingSlipOrder,
    flaggingOrder,
    setFlaggingOrder,
    flagIssueReason,
    setFlagIssueReason,
    orderCounts,
    filteredOrders,
    handleApproveOrderToWarehouse,
    openFlagModal,
    handleConfirmFlagPaymentIssue,
  };
}

export type OrdersApi = ReturnType<typeof useOrders>;
