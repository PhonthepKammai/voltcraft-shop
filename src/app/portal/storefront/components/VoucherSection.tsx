import Link from "next/link";
import { Gift } from "lucide-react";
import type { CouponsApi } from "../hooks/useCoupons";
import VoucherTicket from "./VoucherTicket";

interface VoucherSectionProps {
  coupons: CouponsApi;
  onMessage: (message: string) => void;
}

export default function VoucherSection({ coupons, onMessage }: VoucherSectionProps) {
  const { coupons: list, signedIn, loaded, claiming, claim } = coupons;
  if (loaded && list.length === 0) return null;

  return (
    <section aria-label="กิจกรรมแจกโค้ดส่วนลด" className="rounded-sm bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2 text-base font-medium uppercase text-brand">
          <Gift className="h-5 w-5" /> กิจกรรมแจกโค้ดส่วนลด
        </h2>
        <span className="text-xs text-slate-500">เก็บโค้ดแล้วเลือกใช้ได้ตอนชำระเงิน</span>
      </div>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        {!loaded &&
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[92px] animate-pulse rounded-sm bg-slate-100" />)}
        {list.map((c) => {
          const usedUp = c.usedByMe >= c.perUserLimit;
          const soldOut = !c.claimed && c.claimsLeft === 0;
          let action: React.ReactNode;
          if (usedUp) action = <span className="shrink-0 text-xs text-slate-400">ใช้แล้ว</span>;
          else if (c.claimed) action = <span className="shrink-0 rounded-sm border border-brand px-2 py-1 text-xs text-brand">{c.requiresClaim ? "เก็บแล้ว" : "ใช้ได้เลย"}</span>;
          else if (soldOut) action = <span className="shrink-0 text-xs text-slate-400">หมดแล้ว</span>;
          else if (!signedIn)
            action = (
              <Link href="/portal/auth?next=%2F" className="shrink-0 rounded-sm bg-brand px-3 py-1.5 text-xs text-white hover:bg-brand-dark">
                เก็บ
              </Link>
            );
          else
            action = (
              <button
                type="button"
                disabled={claiming === c.code}
                onClick={async () => onMessage((await claim(c.code)).message)}
                className="shrink-0 rounded-sm bg-brand px-3 py-1.5 text-xs text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {claiming === c.code ? "..." : "เก็บ"}
              </button>
            );
          return <VoucherTicket key={c.code} coupon={c} action={action} dimmed={usedUp || soldOut} />;
        })}
      </div>
    </section>
  );
}
