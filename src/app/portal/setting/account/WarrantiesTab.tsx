import Link from "next/link";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import ProductImage from "../../storefront/components/ui/ProductImage";
import { useWarrantyList } from "./useAccount";
import { Panel, primaryButton, StateNotice } from "./ui";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });

function remaining(endsAt: string, now: number) {
  const ms = new Date(endsAt).getTime() - now;
  const months = Math.max(0, Math.floor(ms / (30.44 * 86_400_000)));
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} ปี` : "", m ? `${m} เดือน` : ""].filter(Boolean).join(" ") || "น้อยกว่า 1 เดือน";
}

/** "การรับประกันสินค้า" — from the user's orders; the warranty starts on delivery. */
export default function WarrantiesTab() {
  const { warranties, state, reload } = useWarrantyList();
  const [now] = useState(() => Date.now());
  if (state !== "ready") return <StateNotice state={state} onRetry={() => void reload()} />;

  return (
    <Panel title="การรับประกันสินค้า" subtitle="ประกันเริ่มนับจากวันที่ได้รับสินค้า ข้อมูลมาจากคำสั่งซื้อของคุณ">
      {warranties.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          <ShieldCheck className="mx-auto mb-2 h-10 w-10 text-slate-300" />
          ยังไม่มีสินค้าที่อยู่ในการรับประกัน
          <div className="mt-4"><Link href="/" className={primaryButton}>ไปช้อปเลย</Link></div>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {warranties.map((w) => {
            const total = w.startsAt && w.endsAt ? new Date(w.endsAt).getTime() - new Date(w.startsAt).getTime() : 0;
            const left = w.endsAt ? Math.max(0, new Date(w.endsAt).getTime() - now) : 0;
            const pct = total ? Math.round((left / total) * 100) : 0;
            return (
              <li key={w.key} className="rounded-sm border border-slate-200 p-4">
                <div className="flex gap-3">
                  <ProductImage product={{ id: w.productId, image: w.image, modelCode: w.modelCode }} alt={w.name} small className="h-16 w-16 shrink-0 border border-slate-200" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-slate-900">{w.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">S/N {w.serialNo}</p>
                  </div>
                  <span
                    className={`h-fit shrink-0 rounded-sm px-2 py-0.5 text-xs ${
                      w.status === "active" ? "bg-emerald-50 text-emerald-700" : w.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {w.status === "active" ? "อยู่ในประกัน" : w.status === "pending" ? "รอรับสินค้า" : "หมดประกัน"}
                  </span>
                </div>
                {w.status === "active" && w.endsAt ? (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>เหลืออีก {remaining(w.endsAt, now)}</span>
                      <span>ถึง {fmt(w.endsAt)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    {w.status === "pending" ? `ประกัน ${w.warrantyYears} ปี จะเริ่มนับเมื่อจัดส่งสำเร็จ` : `หมดประกันเมื่อ ${w.endsAt ? fmt(w.endsAt) : "-"}`}
                  </p>
                )}
                <dl className="mt-3 grid grid-cols-2 gap-1 border-t border-slate-100 pt-3 text-xs">
                  <dt className="text-slate-500">คำสั่งซื้อ</dt><dd className="text-right font-mono text-slate-700">{w.orderNumber}</dd>
                  <dt className="text-slate-500">ระยะประกัน</dt><dd className="text-right text-slate-700">{w.warrantyYears} ปี</dd>
                  <dt className="text-slate-500">วันที่ได้รับสินค้า</dt><dd className="text-right text-slate-700">{w.startsAt ? fmt(w.startsAt) : "-"}</dd>
                  <dt className="text-slate-500">ติดตั้งโดยช่าง</dt><dd className="text-right text-slate-700">{w.installation ? "ใช่" : "ไม่ได้เลือก"}</dd>
                </dl>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-slate-400">หมายเลขเครื่อง (S/N) เป็นหมายเลขจำลองสำหรับงานนี้</p>
    </Panel>
  );
}
