import { Ticket } from "lucide-react";
import { describeCoupon, type CouponView } from "@/lib/couponRules";

interface VoucherTicketProps {
  coupon: CouponView;
  action?: React.ReactNode;
  dimmed?: boolean;
  note?: string;
}

/** Ticket-style voucher card (red stub + details), used on the home page and at checkout. */
export default function VoucherTicket({ coupon, action, dimmed, note }: VoucherTicketProps) {
  const { headline, condition } = describeCoupon(coupon);
  const expires = new Date(coupon.expiresAt).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
  return (
    <div className={`flex min-h-[92px] overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm ${dimmed ? "opacity-60" : ""}`}>
      <div className="relative flex w-24 shrink-0 flex-col items-center justify-center gap-1 bg-brand px-2 text-center text-white">
        <Ticket className="h-6 w-6" />
        <span className="text-[11px] font-bold leading-tight">{coupon.code}</span>
        {/* perforated edge */}
        <span className="absolute -right-1 top-0 flex h-full flex-col justify-around">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="h-2 w-2 rounded-full bg-white" />
          ))}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{headline}</p>
          <p className="text-xs text-slate-600">{condition}</p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {coupon.title} • หมดเขต {expires}
            {coupon.claimsLeft !== null && ` • เหลือ ${coupon.claimsLeft} สิทธิ์`}
          </p>
          {note && <p className="mt-0.5 text-[11px] text-brand">{note}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
