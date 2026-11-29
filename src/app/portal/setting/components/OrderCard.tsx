import type { Dispatch, SetStateAction } from "react";
import { Truck, Wrench } from "lucide-react";
import ProductImage from "../../storefront/components/ui/ProductImage";
import { ORDER_STATUS_TH, type CustomerApplianceOrder } from "../types";
import { formatTHB } from "../utils";

interface OrderCardProps {
  order: CustomerApplianceOrder;
  onTrack: (orderId: string) => void;
  setSelectedOrderModal: Dispatch<SetStateAction<CustomerApplianceOrder | null>>;
}

export default function OrderCard({ order, onTrack, setSelectedOrderModal }: OrderCardProps) {
  const isIssue = order.status === "Payment Issue";
  const isDone = order.status === "Delivered & Installed";

  return (
    <article className="rounded-sm bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-sm">
        <span className="flex items-center gap-2">
          <span className="rounded-sm bg-ink px-1.5 py-0.5 text-[10px] font-medium text-white">Official</span>
          <span className="font-medium text-slate-900">VoltCraft</span>
          <span className="text-xs text-slate-400">• {order.purchaseDate}</span>
        </span>
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTrack(order.id)}
            className="flex items-center gap-1 text-left text-xs text-emerald-600 hover:underline"
          >
            <Truck className="h-4 w-4" /> {order.deliverySlot}
          </button>
          <span className={`border-l border-slate-200 pl-2 text-sm uppercase ${isIssue ? "text-red-600" : isDone ? "text-emerald-600" : "text-brand"}`}>
            {ORDER_STATUS_TH[order.status]}
          </span>
        </span>
      </div>

      <ul className="divide-y divide-slate-100 px-5">
        {order.items.map((item, idx) => {
          const product = item.productId
            ? { id: item.productId, image: item.image ?? "", modelCode: item.sku }
            : undefined;
          return (
          <li key={`${item.sku}-${idx}`} className="flex items-center justify-between gap-3 py-3 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              {product ? (
                <ProductImage product={product} alt={item.name} small className="h-14 w-14 shrink-0 border border-slate-200" />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center border border-slate-200 bg-slate-50 text-slate-400">
                  <Wrench className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <p className="line-clamp-2 text-slate-800">{item.name}</p>
                <p className="text-xs text-slate-500">x{item.qty}</p>
              </div>
            </div>
            <span className="shrink-0 text-brand">{formatTHB(item.priceTHB * item.qty)}</span>
          </li>
          );
        })}
      </ul>

      {order.salesNote && (
        <p className="mx-5 mb-3 rounded-sm bg-red-50 p-3 text-xs text-red-700">
          <span className="font-medium">หมายเหตุจากฝ่ายขาย: </span>
          {order.salesNote}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-dashed border-slate-200 bg-[#fffefb] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">
          หมายเลขคำสั่งซื้อ <span className="font-mono text-slate-700">{order.orderRef}</span> • {order.paymentMethod}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <span className="text-sm text-slate-700">
            ยอดคำสั่งซื้อทั้งหมด: <span className="text-xl text-brand">{formatTHB(order.totalAmountTHB)}</span>
          </span>
          <button
            type="button"
            onClick={() => onTrack(order.id)}
            className="h-10 rounded-sm bg-brand px-5 text-sm text-white hover:bg-brand-dark"
          >
            ติดตามพัสดุ
          </button>
          <button
            type="button"
            onClick={() => setSelectedOrderModal(order)}
            className="h-10 rounded-sm border border-slate-300 px-5 text-sm text-slate-700 hover:bg-slate-50"
          >
            ดูรายละเอียด
          </button>
        </div>
      </div>
    </article>
  );
}
