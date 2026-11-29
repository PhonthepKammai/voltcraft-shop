import { useCallback, useEffect, useState } from "react";
import { X, ClipboardCheck, BadgeCheck, Truck, PackageCheck, Package, MapPin, FastForward, AlertTriangle, Copy } from "lucide-react";
import { SHIPMENT_STEPS, type ShipmentStep, type TrackingView } from "@/lib/orderTypes";
import type { CustomerApplianceOrder } from "../types";

interface TrackingModalProps {
  order: CustomerApplianceOrder;
  onClose: () => void;
  onUpdate: (orderNumber: string, tracking: TrackingView) => void;
}

/** The 5 milestones shown at the top (like Shopee's order status bar). */
const MILESTONES: Array<{ step: ShipmentStep; label: string; icon: typeof Package }> = [
  { step: "ordered", label: "คำสั่งซื้อสำเร็จ", icon: ClipboardCheck },
  { step: "confirmed", label: "ยืนยันคำสั่งซื้อ", icon: BadgeCheck },
  { step: "shipped", label: "ส่งมอบให้ขนส่ง", icon: Truck },
  { step: "out_for_delivery", label: "กำลังนำส่ง", icon: Package },
  { step: "delivered", label: "จัดส่งสำเร็จ", icon: PackageCheck },
];

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function TrackingModal({ order, onClose, onUpdate }: TrackingModalProps) {
  const [tracking, setTracking] = useState<TrackingView | undefined>(order.tracking);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const apply = useCallback(
    (t: TrackingView) => {
      setTracking(t);
      onUpdate(order.id, t);
    },
    [order.id, onUpdate]
  );

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/tracking`, { cache: "no-store" });
      if (!res.ok) return;
      apply(((await res.json()) as { tracking: TrackingView }).tracking);
    } catch {
      // keep showing the last known state
    }
  }, [order.id, apply]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
    const poll = setInterval(load, 5000);
    return () => clearInterval(poll);
  }, [load]);

  const advance = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/tracking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = (await res.json().catch(() => ({}))) as { tracking?: TrackingView; message?: string };
      if (data.tracking) apply(data.tracking);
      if (!res.ok) setMessage(data.message ?? "จำลองไม่สำเร็จ");
    } catch {
      setMessage("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setBusy(false);
    }
  };

  const stepIndex = tracking ? SHIPMENT_STEPS.indexOf(tracking.status) : 0;
  const eventAt = (step: ShipmentStep) => tracking?.events.find((e) => e.code === step)?.at;
  const delivered = tracking?.status === "delivered";
  // Where the parcel is on the route line (stop index; .5 = travelling between stops).
  const POSITION: Record<ShipmentStep, number> = {
    ordered: 0, confirmed: 0, packed: 0, shipped: 0.5, sorting: 1, hub: 2, out_for_delivery: 3.5, delivered: 4,
  };
  const routeCount = tracking?.route.length ?? 5;
  const truckPct = tracking && routeCount > 1 ? Math.min(100, (POSITION[tracking.status] / (routeCount - 1)) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="ติดตามพัสดุ"
        className="max-h-[94vh] w-full overflow-y-auto rounded-t-lg bg-[#f5f5f5] shadow-2xl sm:max-w-3xl sm:rounded-sm"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-brand bg-ink px-5 py-3 text-white">
          <div>
            <h3 className="text-base font-medium">ติดตามพัสดุ</h3>
            <p className="font-mono text-xs text-white/70">คำสั่งซื้อ {order.orderRef}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center text-white/80 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!tracking ? (
          <p className="bg-white p-10 text-center text-sm text-slate-500">กำลังโหลดข้อมูลการจัดส่ง...</p>
        ) : (
          <div className="space-y-3 p-3 sm:p-4">
            {/* Milestones */}
            <section className="rounded-sm bg-white px-3 py-6 sm:px-6">
              <ol className="relative grid grid-cols-5">
                {MILESTONES.map((m, i) => {
                  const done = SHIPMENT_STEPS.indexOf(m.step) <= stepIndex;
                  const at = eventAt(m.step);
                  return (
                    <li key={m.step} className="relative flex flex-col items-center text-center">
                      {i > 0 && (
                        <span className={`absolute right-1/2 top-6 h-1 w-full -translate-y-1/2 ${done ? "bg-emerald-500" : "bg-slate-200"}`} />
                      )}
                      <span
                        className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-4 bg-white ${
                          done ? "border-emerald-500 text-emerald-500" : "border-slate-200 text-slate-300"
                        }`}
                      >
                        <m.icon className="h-5 w-5" />
                      </span>
                      <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${done ? "text-slate-800" : "text-slate-400"}`}>{m.label}</span>
                      {at && <span className="mt-0.5 text-[10px] text-slate-400">{formatTime(at)}</span>}
                    </li>
                  );
                })}
              </ol>
            </section>

            {tracking.held && (
              <div className="flex items-start gap-2 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                พักการจัดส่งชั่วคราว ฝ่ายขายกำลังตรวจสอบการชำระเงิน สถานะจะเดินต่อเมื่อได้รับการอนุมัติ
              </div>
            )}

            {/* Carrier + route map */}
            <section className="rounded-sm bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-slate-700">
                  <Truck className="h-4 w-4 text-brand" /> {tracking.carrier}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(tracking.trackingNo);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="flex items-center gap-1.5 font-mono text-slate-700 hover:text-brand"
                >
                  เลขพัสดุ {tracking.trackingNo}
                  <Copy className="h-3.5 w-3.5" />
                  {copied && <span className="font-sans text-xs text-emerald-600">คัดลอกแล้ว</span>}
                </button>
              </div>

              <div className="mt-6 pb-2">
                {/* Line runs between the centres of the first and last label columns (10%–90%). */}
                <div className="relative mx-[10%] h-14">
                  <div className="absolute left-0 right-0 top-6 h-1.5 rounded-full bg-slate-200" />
                  <div className="absolute left-0 top-6 h-1.5 rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${truckPct}%` }} />
                  {tracking.route.map((stop, i) => (
                    <span
                      key={stop.label}
                      className={`absolute top-[18px] h-4 w-4 -translate-x-1/2 rounded-full border-2 ${
                        stop.reached ? "border-emerald-500 bg-emerald-500" : "border-slate-300 bg-white"
                      }`}
                      style={{ left: `${(i / (tracking.route.length - 1)) * 100}%` }}
                    />
                  ))}
                  <span
                    className="absolute top-0 -translate-x-1/2 transition-all duration-700"
                    style={{ left: `${truckPct}%` }}
                    aria-label="ตำแหน่งพัสดุตอนนี้"
                  >
                    {delivered ? <MapPin className="h-6 w-6 fill-brand text-white" /> : <Truck className="h-6 w-6 text-brand" />}
                  </span>
                </div>
                <ol className="mt-1 grid grid-cols-5 gap-1">
                  {tracking.route.map((stop) => (
                    <li
                      key={stop.label}
                      className={`break-words text-center text-[10px] leading-tight sm:text-[11px] ${stop.reached ? "text-slate-800" : "text-slate-400"}`}
                    >
                      {stop.label}
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* Timeline */}
            <section className="rounded-sm bg-white p-4 sm:p-5">
              <h4 className="mb-3 text-sm font-medium text-slate-900">สถานะการจัดส่ง</h4>
              <ol className="space-y-0">
                {[...tracking.events].reverse().map((e, i, arr) => (
                  <li key={e.code} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < arr.length - 1 && <span className="absolute left-[7px] top-4 h-full w-px bg-slate-200" />}
                    <span
                      className={`relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full ${
                        i === 0 ? "bg-emerald-500 ring-4 ring-emerald-100" : "bg-slate-300"
                      }`}
                    />
                    <div className="min-w-0 text-sm">
                      <p className={i === 0 ? "font-medium text-emerald-600" : "text-slate-700"}>{e.title}</p>
                      {e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatTime(e.at)} • {e.location}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-sm bg-white p-4 text-sm sm:p-5">
              <h4 className="mb-1 flex items-center gap-1.5 font-medium text-slate-900">
                <MapPin className="h-4 w-4 text-brand" /> ที่อยู่ในการจัดส่ง
              </h4>
              <p className="text-slate-600">{order.shippingAddressSummary}</p>
            </section>

            {tracking.simulation && (
              <section className="flex flex-col gap-3 rounded-sm border border-dashed border-slate-300 bg-white p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">โหมดจำลองการจัดส่ง</p>
                  <p className="text-xs text-slate-500">
                    {delivered
                      ? "พัสดุถึงปลายทางแล้ว"
                      : tracking.nextEventAt
                        ? `สถานะจะอัปเดตเองเวลา ${formatTime(tracking.nextEventAt)} หรือกดปุ่มเพื่อข้ามไปขั้นถัดไป`
                        : "รอการตรวจสอบจากฝ่ายขาย"}
                  </p>
                  {message && <p className="mt-1 text-xs text-red-600">{message}</p>}
                </div>
                <button
                  type="button"
                  onClick={advance}
                  disabled={busy || delivered || tracking.held}
                  className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  <FastForward className="h-4 w-4" />
                  {busy ? "กำลังจำลอง..." : "จำลองขั้นถัดไป"}
                </button>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
