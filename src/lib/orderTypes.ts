// Client-safe order types shared by the API routes and the portal pages.
// Keep this file free of server-only imports.

export const ORDER_STATUSES = ["pending_verification", "approved", "payment_issue"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PAYMENT_METHODS = ["cod", "bank_transfer"] as const;
export type OrderPaymentMethod = (typeof ORDER_PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS = {
  cod: "Cash on Delivery",
  bank_transfer: "Bank Transfer (Pay Later)",
} as const satisfies Record<OrderPaymentMethod, string>;

/** Thai labels for customer-facing pages. */
export const PAYMENT_METHOD_LABELS_TH: Record<OrderPaymentMethod, string> = {
  cod: "เก็บเงินปลายทาง",
  bank_transfer: "โอนเงินผ่านธนาคาร (ชำระภายหลัง)",
};

export interface OrderItemView {
  productId: string;
  modelCode: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  addOnInstallation: boolean;
  addOnHaulAway: boolean;
  lineTotal: number;
  /** Bought at a Flash Sale price in this round. */
  flashRoundId?: string;
}

export interface OrderView {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: OrderPaymentMethod;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  customerEmail: string;
  items: OrderItemView[];
  pricing: {
    subtotal: number;
    installCount: number;
    addOns: number;
    shippingFee: number;
    totalSavings: number;
    discount: number;
    couponCode?: string;
    total: number;
  };
  shipping: {
    fullName: string;
    phone: string;
    addressLine: string;
    district: string;
    province: string;
    postalCode: string;
    note?: string;
  };
  salesNote?: string;
  verifiedBy?: string;
  /** Shipment tracking (attached by the order APIs). */
  tracking?: TrackingView;
}

/** Body accepted by POST /api/orders. Prices are never accepted from the browser. */
export interface CreateOrderRequest {
  items: Array<{
    productId: string;
    quantity: number;
    addOnInstallation: boolean;
    addOnHaulAway: boolean;
  }>;
  shipping: OrderView["shipping"];
  paymentMethod: OrderPaymentMethod;
  idempotencyKey?: string;
  couponCode?: string;
}

/** Response of POST /api/orders/quote: the server's price for a cart (nothing is saved). */
export interface OrderQuote {
  items: OrderItemView[];
  pricing: OrderView["pricing"];
  /** Present when a coupon code was sent but cannot be used. */
  couponError?: string;
}

export const MAX_QUANTITY_PER_ITEM = 20;
export const MAX_CART_LINES = 20;

/**
 * Splits an order into invoice lines (products, setup, discount, delivery), in
 * baht. The lines add up exactly to pricing.total.
 */
export function orderInvoiceLinesTHB(order: OrderView) {
  const lines: Array<{
    key: string;
    sku: string;
    name: string;
    image?: string;
    quantity: number;
    unitPriceTHB: number;
    isService: boolean;
  }> = order.items.map((item) => ({
    key: item.productId,
    sku: item.modelCode,
    name: item.name,
    image: item.image,
    quantity: item.quantity,
    unitPriceTHB: item.unitPrice,
    isService: false,
  }));
  if (order.pricing.installCount > 0) {
    lines.push({
      key: "setup",
      sku: "VC-SRV-INST",
      name: "บริการติดตั้งโดยช่างมืออาชีพ",
      quantity: order.pricing.installCount,
      unitPriceTHB: Math.round(order.pricing.addOns / order.pricing.installCount),
      isService: true,
    });
  }
  if (order.pricing.discount > 0) {
    lines.push({
      key: "discount",
      sku: order.pricing.couponCode ?? "COUPON",
      name: `ส่วนลดโค้ด ${order.pricing.couponCode ?? ""}`.trim(),
      quantity: 1,
      unitPriceTHB: -order.pricing.discount,
      isService: true,
    });
  }
  if (order.pricing.shippingFee > 0) {
    lines.push({
      key: "delivery",
      sku: "VC-SRV-DLV",
      name: "ค่าจัดส่ง",
      quantity: 1,
      unitPriceTHB: order.pricing.shippingFee,
      isService: true,
    });
  }
  return lines;
}

export function formatOrderDate(iso: string, locale = "en-GB") {
  return new Date(iso).toLocaleString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// Shipment tracking (simulated carrier)
// ---------------------------------------------------------------------------

export const SHIPMENT_STEPS = [
  "ordered",
  "confirmed",
  "packed",
  "shipped",
  "sorting",
  "hub",
  "out_for_delivery",
  "delivered",
] as const;
export type ShipmentStep = (typeof SHIPMENT_STEPS)[number];

export interface TrackingEventView {
  code: ShipmentStep;
  title: string;
  detail?: string;
  location: string;
  at: string;
}

export interface TrackingView {
  carrier: string;
  trackingNo: string;
  status: ShipmentStep;
  /** Events that have happened, oldest first. */
  events: TrackingEventView[];
  /** Route stops for the map, in order; `reached` marks where the parcel has been. */
  route: Array<{ label: string; reached: boolean }>;
  /** Paused because the sales team flagged a payment issue. */
  held: boolean;
  nextEventAt: string | null;
  /** Demo mode: steps advance on a timer and can be skipped ahead. */
  simulation: boolean;
}

/** Shopee-style buckets for the "My purchases" tabs. */
export function trackingBucket(status: ShipmentStep, held: boolean): "to_ship" | "to_receive" | "completed" | "issue" {
  if (held) return "issue";
  if (status === "delivered") return "completed";
  if (status === "shipped" || status === "sorting" || status === "hub" || status === "out_for_delivery") return "to_receive";
  return "to_ship";
}
