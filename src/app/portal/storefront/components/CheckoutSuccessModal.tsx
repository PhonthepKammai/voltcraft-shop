import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PAYMENT_METHOD_LABELS_TH, type OrderView } from "@/lib/orderTypes";
import { formatBaht } from "../pricing";

interface CheckoutSuccessModalProps {
  order: OrderView;
  onClose: () => void;
  onComplete: () => void;
}

export default function CheckoutSuccessModal({ order, onClose, onComplete }: CheckoutSuccessModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="สั่งซื้อสำเร็จ"
        className="w-full max-w-md rounded-sm bg-white p-6 text-center shadow-2xl">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h3 className="mt-3 text-xl font-medium text-slate-900">สั่งซื้อสำเร็จ!</h3>
        <p className="mt-1 text-sm text-slate-500">ขอบคุณที่สั่งซื้อสินค้ากับ VoltCraft</p>

        <div className="mt-5 rounded-sm bg-[#fafafa] p-4">
          <p className="text-xs text-slate-500">หมายเลขคำสั่งซื้อ</p>
          <p className="mt-1 select-all font-mono text-2xl font-bold tracking-wide text-brand">{order.orderNumber}</p>
        </div>

        <dl className="mt-4 space-y-2 text-left text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">ยอดชำระ</dt><dd className="font-medium text-brand">{formatBaht(order.pricing.total)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">ชำระเงิน</dt><dd className="text-slate-800">{PAYMENT_METHOD_LABELS_TH[order.paymentMethod]}</dd></div>
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">จัดส่งถึง</dt><dd className="truncate text-slate-800">{order.shipping.fullName} • {order.shipping.phone}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">สถานะ</dt><dd className="text-emerald-600">{order.tracking?.events.at(-1)?.title ?? "คำสั่งซื้อสำเร็จ"}</dd></div>
        </dl>
        {order.tracking && (
          <p className="mt-3 text-xs text-slate-500">
            เลขพัสดุ <span className="font-mono">{order.tracking.trackingNo}</span> ({order.tracking.carrier}) • ติดตามสถานะได้ที่ &quot;การซื้อของฉัน&quot;
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2">
          <Link
            href={`/portal/setting?tab=orders&track=${encodeURIComponent(order.orderNumber)}`}
            className="flex h-10 items-center justify-center rounded-sm border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"
          >
            ติดตามพัสดุ
          </Link>
          <button type="button" onClick={onComplete} className="h-10 rounded-sm bg-brand text-sm text-white hover:bg-brand-dark">
            ช้อปต่อ
          </button>
        </div>
      </div>
    </div>
  );
}
