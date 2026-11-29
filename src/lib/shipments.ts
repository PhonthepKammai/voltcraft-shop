import "server-only";
import { randomInt } from "crypto";
import type { WithId } from "mongodb";
import { getOrdersCollection, getShipmentsCollection, type OrderDocument, type ShipmentDocument, type ShipmentEventDocument } from "./db";
import type { ShipmentStep, TrackingView } from "./orderTypes";

/**
 * Simulated carrier ("VoltCraft Express"). When an order is placed, a full
 * delivery timeline is scheduled, one step every SIMULATION_STEP_SECONDS
 * (default 60s). Tracking shows only the steps whose time has passed, so the
 * parcel "moves" without any background job.
 */
export const CARRIER = "VoltCraft Express";

export function simulationEnabled() {
  return process.env.SIMULATE_SHIPPING !== "false";
}

function stepMs() {
  const seconds = Number(process.env.SIMULATION_STEP_SECONDS);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : 60) * 1000;
}

const RIDERS = ["คุณสมศักดิ์", "คุณวิชัย", "คุณประเสริฐ", "คุณอนันต์", "คุณสุรชัย"];

function isBangkok(province: string) {
  return /กรุงเทพ|bangkok|กทม/i.test(province);
}

export function buildTimeline(order: Pick<OrderDocument, "shipping" | "items" | "pricing">, start: Date) {
  const { shipping } = order;
  const bangkok = isBangkok(shipping.province);
  const hub = bangkok ? `ศูนย์กระจายสินค้า ${shipping.district}` : `ศูนย์กระจายสินค้า จ.${shipping.province}`;
  const branch = `สาขา ${shipping.district}`;
  const rider = RIDERS[randomInt(RIDERS.length)];
  const install = order.pricing.installCount > 0;
  const route = ["คลังสินค้า VoltCraft บางนา", "ศูนย์คัดแยก ลาดกระบัง", hub, branch, "ที่อยู่ผู้รับ"];

  const steps: Array<Omit<ShipmentEventDocument, "at">> = [
    { code: "ordered", title: "คำสั่งซื้อสำเร็จ", detail: "ระบบได้รับคำสั่งซื้อของคุณแล้ว", location: "VoltCraft Online" },
    { code: "confirmed", title: "ยืนยันคำสั่งซื้อแล้ว", detail: "ผู้ขายตรวจสอบคำสั่งซื้อเรียบร้อย", location: "VoltCraft Online" },
    { code: "packed", title: "ผู้ขายกำลังเตรียมพัสดุ", detail: "บันทึกหมายเลขเครื่องและแพ็กสินค้า", location: route[0] },
    { code: "shipped", title: `ส่งมอบพัสดุให้ ${CARRIER} แล้ว`, location: route[0] },
    { code: "sorting", title: "พัสดุถึงศูนย์คัดแยกสินค้า", location: route[1] },
    { code: "hub", title: "พัสดุถึงศูนย์กระจายสินค้าปลายทาง", location: hub },
    {
      code: "out_for_delivery",
      title: "พนักงานกำลังนำส่งพัสดุ",
      detail: `${rider} จะโทรหาคุณก่อนเข้าส่ง${install ? " พร้อมช่างติดตั้ง" : ""}`,
      location: branch,
    },
    {
      code: "delivered",
      title: "จัดส่งสำเร็จ",
      detail: `ผู้รับ: ${shipping.fullName}${install ? " • ช่างติดตั้งและทดสอบเครื่องเรียบร้อย" : ""}`,
      location: `${shipping.addressLine}, ${shipping.district}, ${shipping.province}`,
    },
  ];
  const ms = stepMs();
  return {
    route,
    events: steps.map((s, i) => ({ ...s, at: new Date(start.getTime() + i * ms) })),
  };
}

function trackingNumber() {
  return `VCX${String(randomInt(10 ** 9)).padStart(9, "0")}TH`;
}

/** Events that have happened by `now` (or by the time the shipment was put on hold). */
function visibleEvents(s: ShipmentDocument, now: Date) {
  const cutoff = s.heldAt && s.heldAt < now ? s.heldAt : now;
  return s.events.filter((e, i) => i === 0 || e.at <= cutoff);
}

export function toTrackingView(s: ShipmentDocument, now: Date = new Date()): TrackingView {
  const visible = visibleEvents(s, now);
  const last = visible[visible.length - 1];
  const reachedStops = (() => {
    switch (last.code) {
      case "ordered":
      case "confirmed":
        return 0;
      case "packed":
      case "shipped":
        return 1;
      case "sorting":
        return 2;
      case "hub":
        return 3;
      case "out_for_delivery":
        return 4;
      case "delivered":
        return 5;
    }
  })();
  const next = s.heldAt ? null : s.events[visible.length];
  return {
    carrier: s.carrier,
    trackingNo: s.trackingNo,
    status: last.code,
    events: visible.map((e) => ({ code: e.code, title: e.title, detail: e.detail, location: e.location, at: e.at.toISOString() })),
    route: s.route.map((label, i) => ({ label, reached: i < reachedStops })),
    held: Boolean(s.heldAt),
    nextEventAt: next ? next.at.toISOString() : null,
    simulation: simulationEnabled(),
  };
}

/**
 * Returns the order's shipment (creating the simulated timeline the first time)
 * and keeps the stored status in step with the clock. In simulation mode an
 * order still awaiting verification is approved automatically once the
 * "confirmed" step has passed, so the demo runs end to end.
 */
export async function syncShipment(order: WithId<OrderDocument>, now: Date = new Date()): Promise<TrackingView> {
  const shipments = await getShipmentsCollection();
  let shipment = await shipments.findOne({ orderId: order._id });
  if (!shipment) {
    const { route, events } = buildTimeline(order, now);
    const doc: ShipmentDocument = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      carrier: CARRIER,
      trackingNo: trackingNumber(),
      status: "ordered",
      events,
      route,
      createdAt: now,
      ...(order.status === "payment_issue" ? { heldAt: now } : {}),
    };
    try {
      await shipments.insertOne(doc);
      shipment = doc as WithId<ShipmentDocument>;
    } catch {
      // Created at the same moment by another request.
      shipment = await shipments.findOne({ orderId: order._id });
      if (!shipment) throw new Error("shipment not available");
    }
  }

  const view = toTrackingView(shipment, now);
  if (view.status !== shipment.status) {
    const update: Partial<ShipmentDocument> = { status: view.status };
    if (!shipment.shippedAt && SHIPPED_OR_LATER.has(view.status)) {
      update.shippedAt = shipment.events.find((e) => e.code === "shipped")?.at;
      update.packedBy = "คลังสินค้า VoltCraft (จำลอง)";
    }
    await shipments.updateOne({ _id: shipment._id }, { $set: update });
  }

  if (simulationEnabled() && order.status === "pending_verification" && view.status !== "ordered" && !view.held) {
    await (await getOrdersCollection()).updateOne(
      { _id: order._id, status: "pending_verification" },
      {
        $set: { status: "approved", verifiedBy: "ระบบจำลอง (อัตโนมัติ)", updatedAt: now },
        $push: { statusHistory: { status: "approved", at: now, by: "simulation" } },
      }
    );
    order.status = "approved";
    order.verifiedBy = "ระบบจำลอง (อัตโนมัติ)";
  }
  return view;
}

const SHIPPED_OR_LATER = new Set<ShipmentStep>(["shipped", "sorting", "hub", "out_for_delivery", "delivered"]);

/** Demo: make the next step happen now (later steps keep their spacing). */
export async function advanceShipment(order: WithId<OrderDocument>, now: Date = new Date()) {
  await syncShipment(order, now);
  const shipments = await getShipmentsCollection();
  const shipment = await shipments.findOne({ orderId: order._id });
  if (!shipment) throw new Error("shipment not available");
  if (shipment.heldAt) return { ok: false as const, message: "คำสั่งซื้อนี้ถูกพักไว้ รอฝ่ายขายตรวจสอบ" };
  const index = shipment.events.findIndex((e) => e.at > now);
  if (index === -1) return { ok: false as const, message: "พัสดุจัดส่งสำเร็จแล้ว" };
  const shift = shipment.events[index].at.getTime() - now.getTime();
  const events = shipment.events.map((e, i) => (i >= index ? { ...e, at: new Date(e.at.getTime() - shift) } : e));
  await shipments.updateOne({ _id: shipment._id }, { $set: { events } });
  return { ok: true as const };
}

/** Sales flagged a payment issue: freeze the timeline where it is. */
export async function holdShipment(orderId: WithId<OrderDocument>["_id"], now: Date = new Date()) {
  const shipments = await getShipmentsCollection();
  await shipments.updateOne({ orderId, heldAt: { $exists: false } }, { $set: { heldAt: now } });
}

/** Sales approved again: continue from where it stopped, shifting the remaining steps. */
export async function resumeShipment(orderId: WithId<OrderDocument>["_id"], now: Date = new Date()) {
  const shipments = await getShipmentsCollection();
  const shipment = await shipments.findOne({ orderId });
  if (!shipment?.heldAt) return;
  const pause = now.getTime() - shipment.heldAt.getTime();
  const heldAt = shipment.heldAt;
  const events = shipment.events.map((e) => (e.at > heldAt ? { ...e, at: new Date(e.at.getTime() + pause) } : e));
  await shipments.updateOne({ _id: shipment._id }, { $set: { events }, $unset: { heldAt: "" } });
}
