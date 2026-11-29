import "server-only";
import { createHash } from "crypto";
import type { ObjectId } from "mongodb";
import { getOrdersCollection, getProductsCollection, getShipmentsCollection } from "./db";
import { toTrackingView } from "./shipments";

/**
 * Warranties are worked out from the user's own orders (`orders`) and their
 * deliveries (`shipments`); the warranty length comes from `products.specs`.
 * Nothing is stored twice.
 */

export interface WarrantyView {
  key: string;
  orderNumber: string;
  productId: string;
  name: string;
  modelCode: string;
  image: string;
  serialNo: string;
  warrantyYears: number;
  /** "active" after delivery, "pending" while the order is on its way, "expired" after the end date. */
  status: "active" | "pending" | "expired";
  startsAt: string | null;
  endsAt: string | null;
  installation: boolean;
}

function serialFor(orderNumber: string, productId: string, unit: number) {
  const digest = createHash("sha1").update(`${orderNumber}:${productId}:${unit}`).digest("hex").slice(0, 8).toUpperCase();
  return `SN-${productId.toUpperCase().replace(/^VC-/, "")}-${digest}`;
}

export async function listWarranties(userId: ObjectId, now: Date = new Date()): Promise<WarrantyView[]> {
  const orders = await (await getOrdersCollection())
    .find({ userId, status: { $in: ["pending_verification", "approved"] } })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
  if (orders.length === 0) return [];

  const [shipments, products] = await Promise.all([
    (await getShipmentsCollection()).find({ orderId: { $in: orders.map((o) => o._id) } }).toArray(),
    (await getProductsCollection())
      .find({ sku: { $in: [...new Set(orders.flatMap((o) => o.items.map((i) => i.productId)))] } }, { projection: { sku: 1, specs: 1 } })
      .toArray(),
  ]);
  const yearsBySku = new Map(products.map((p) => [p.sku, p.specs?.warrantyYears ?? 1]));

  const result: WarrantyView[] = [];
  for (const order of orders) {
    const shipment = shipments.find((s) => s.orderId.equals(order._id));
    const tracking = shipment ? toTrackingView(shipment, now) : null;
    const deliveredAt = tracking?.status === "delivered" ? tracking.events.find((e) => e.code === "delivered")?.at ?? null : null;
    for (const item of order.items) {
      const years = yearsBySku.get(item.productId) ?? 1;
      const endsAt = deliveredAt ? new Date(new Date(deliveredAt).setFullYear(new Date(deliveredAt).getFullYear() + years)) : null;
      for (let unit = 0; unit < Math.min(item.quantity, 5); unit++) {
        result.push({
          key: `${order.orderNumber}-${item.productId}-${unit}`,
          orderNumber: order.orderNumber,
          productId: item.productId,
          name: item.name,
          modelCode: item.modelCode,
          image: item.image || `/products/${item.productId}.png`,
          serialNo: serialFor(order.orderNumber, item.productId, unit),
          warrantyYears: years,
          status: !deliveredAt ? "pending" : endsAt && endsAt < now ? "expired" : "active",
          startsAt: deliveredAt,
          endsAt: endsAt ? endsAt.toISOString() : null,
          installation: item.addOnInstallation,
        });
      }
    }
  }
  return result;
}
