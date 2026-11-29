import Link from "next/link";
import { useState, type Dispatch, type SetStateAction } from "react";
import { ClipboardList, Search } from "lucide-react";
import type { OrdersLoadState } from "../hooks/useOrders";
import { trackingBucket } from "@/lib/orderTypes";
import type { CustomerApplianceOrder } from "../types";
import OrderCard from "./OrderCard";

interface OrdersTabProps {
  orders: CustomerApplianceOrder[];
  loadState: OrdersLoadState;
  onRetry: () => void;
  onTrack: (orderId: string) => void;
  setSelectedOrderModal: Dispatch<SetStateAction<CustomerApplianceOrder | null>>;
}

type Bucket = ReturnType<typeof trackingBucket>;
const STATUS_TABS: Array<{ id: "all" | Bucket; label: string }> = [
  { id: "all", label: "ทั้งหมด" },
  { id: "to_ship", label: "ที่ต้องจัดส่ง" },
  { id: "to_receive", label: "ที่ต้องได้รับ" },
  { id: "completed", label: "สำเร็จแล้ว" },
  { id: "issue", label: "มีปัญหา" },
];

function bucketOf(o: CustomerApplianceOrder): Bucket {
  if (o.status === "Payment Issue") return "issue";
  return o.tracking ? trackingBucket(o.tracking.status, o.tracking.held) : "to_ship";
}

export default function OrdersTab({ orders, loadState, onRetry, onTrack, setSelectedOrderModal }: OrdersTabProps) {
  const [statusTab, setStatusTab] = useState<(typeof STATUS_TABS)[number]["id"]>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const visible = orders.filter(
    (o) =>
      (statusTab === "all" || bucketOf(o) === statusTab) &&
      (!q || o.orderRef.toLowerCase().includes(q) || o.items.some((i) => i.name.toLowerCase().includes(q)))
  );
  const countFor = (id: (typeof STATUS_TABS)[number]["id"]) =>
    id === "all" ? orders.length : orders.filter((o) => bucketOf(o) === id).length;

  return (
    <section aria-label="การซื้อของฉัน" className="space-y-3">
      <div role="tablist" aria-label="สถานะคำสั่งซื้อ" className="flex overflow-x-auto rounded-sm bg-white shadow-sm">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={statusTab === t.id}
            onClick={() => setStatusTab(t.id)}
            className={`flex-1 shrink-0 whitespace-nowrap border-b-2 px-4 py-4 text-sm ${
              statusTab === t.id ? "border-brand text-brand" : "border-transparent text-slate-700 hover:text-brand"
            }`}
          >
            {t.label}
            {loadState === "ready" && countFor(t.id) > 0 && <span className="ml-1">({countFor(t.id)})</span>}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-3 rounded-sm bg-[#eaeaea] px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาด้วยหมายเลขคำสั่งซื้อ หรือชื่อสินค้า"
          aria-label="ค้นหาคำสั่งซื้อ"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500"
        />
      </label>

      {loadState === "loading" && (
        <div className="rounded-sm bg-white p-10 text-center text-sm text-slate-500 shadow-sm">กำลังโหลดคำสั่งซื้อ...</div>
      )}

      {loadState === "signed-out" && (
        <div className="rounded-sm bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-slate-700">กรุณาเข้าสู่ระบบเพื่อดูคำสั่งซื้อของคุณ</p>
          <a href="/portal/auth?next=%2Fportal%2Fsetting%3Ftab%3Dorders"
            className="mt-4 inline-flex h-10 items-center rounded-sm bg-brand px-8 text-sm text-white hover:bg-brand-dark">
            เข้าสู่ระบบ
          </a>
        </div>
      )}

      {loadState === "error" && (
        <div className="rounded-sm bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-red-600">โหลดคำสั่งซื้อไม่สำเร็จ</p>
          <button type="button" onClick={onRetry} className="mt-4 h-10 rounded-sm border border-slate-300 px-6 text-sm text-slate-700 hover:bg-slate-50">
            ลองอีกครั้ง
          </button>
        </div>
      )}

      {loadState === "ready" && visible.length === 0 && (
        <div className="rounded-sm bg-white px-4 py-16 text-center shadow-sm">
          <ClipboardList className="mx-auto h-16 w-16 text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">{orders.length === 0 ? "ยังไม่มีคำสั่งซื้อ" : "ไม่พบคำสั่งซื้อในหมวดนี้"}</p>
          {orders.length === 0 && (
            <Link href="/" className="mt-4 inline-flex h-10 items-center rounded-sm bg-brand px-8 text-sm text-white hover:bg-brand-dark">
              ไปช้อปปิ้งกันเลย
            </Link>
          )}
        </div>
      )}

      {visible.map((order) => (
        <OrderCard key={order.id} order={order} onTrack={onTrack} setSelectedOrderModal={setSelectedOrderModal} />
      ))}
    </section>
  );
}
