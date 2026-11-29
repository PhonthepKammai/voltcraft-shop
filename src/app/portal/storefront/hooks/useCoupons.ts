import { useCallback, useEffect, useState } from "react";
import type { CouponView } from "@/lib/couponRules";

/** Vouchers running now, with this user's claim/use state, plus "เก็บโค้ด". */
export function useCoupons() {
  const [coupons, setCoupons] = useState<CouponView[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [claiming, setClaiming] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/coupons", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { coupons: CouponView[]; signedIn: boolean };
      setCoupons(data.coupons);
      setSignedIn(data.signedIn);
    } catch {
      setCoupons([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
  }, [reload]);

  const claim = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      setClaiming(code);
      try {
        const res = await fetch("/api/coupons/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        await reload();
        return { ok: res.ok, message: data.message ?? (res.ok ? "เก็บโค้ดแล้ว" : "เก็บโค้ดไม่สำเร็จ") };
      } catch {
        return { ok: false, message: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" };
      } finally {
        setClaiming(null);
      }
    },
    [reload]
  );

  return { coupons, signedIn, loaded, claiming, claim, reload };
}

export type CouponsApi = ReturnType<typeof useCoupons>;
