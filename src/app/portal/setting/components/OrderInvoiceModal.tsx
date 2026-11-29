import type { Dispatch, SetStateAction } from "react";
import { X } from "lucide-react";
import { ORDER_STATUS_TH, type CustomerApplianceOrder, type TriggerToast } from "../types";
import { formatTHB } from "../utils";

interface OrderInvoiceModalProps {
  profile?: unknown;
  selectedOrderModal: CustomerApplianceOrder;
  setSelectedOrderModal: Dispatch<SetStateAction<CustomerApplianceOrder | null>>;
  triggerToast: TriggerToast;
}

/** Order details for the customer. Recipient details come from the order itself. */
export default function OrderInvoiceModal({ selectedOrderModal: order, setSelectedOrderModal }: OrderInvoiceModalProps) {
  const close = () => setSelectedOrderModal(null);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={close}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="รายละเอียดคำสั่งซื้อ"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sm bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-lg text-slate-900">รายละเอียดคำสั่งซื้อ</h3>
            <p className="font-mono text-sm text-brand">{order.orderRef}</p>
          </div>
          <button type="button" onClick={close} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center text-slate-500 hover:text-slate-900">
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="space-y-2 px-5 py-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">สถานะ</dt><dd className="text-brand">{ORDER_STATUS_TH[order.status]}</dd></div>
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">วันที่สั่งซื้อ</dt><dd className="text-slate-800">{order.purchaseDate}</dd></div>
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">การชำระเงิน</dt><dd className="text-right text-slate-800">{order.paymentMethod}</dd></div>
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">จัดส่งถึง</dt><dd className="text-right text-slate-800">{order.shippingAddressSummary}</dd></div>
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">การจัดส่ง</dt><dd className="text-right text-slate-800">{order.deliverySlot}</dd></div>
        </dl>

        <ul className="divide-y divide-slate-100 border-y border-slate-100 px-5">
          {order.items.map((it, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 text-slate-800">{it.name} <span className="text-slate-500">x{it.qty}</span></span>
              <span className="shrink-0 text-slate-800">{formatTHB(it.priceTHB * it.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between px-5 py-4">
          <span className="text-sm text-slate-700">ยอดรวมทั้งหมด (รวม VAT)</span>
          <span className="text-xl font-medium text-brand">{formatTHB(order.totalAmountTHB)}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 px-5 pb-5">
          <button type="button" onClick={() => window.print()} className="h-10 rounded-sm border border-slate-300 text-sm text-slate-700 hover:bg-slate-50">
            พิมพ์
          </button>
          <button type="button" onClick={close} className="h-10 rounded-sm bg-brand text-sm text-white hover:bg-brand-dark">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
