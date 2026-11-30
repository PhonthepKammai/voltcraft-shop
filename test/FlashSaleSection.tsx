"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

export interface FlashSaleCardItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  originalPrice: number;
  salePrice: number;
  stockLimit: number;
  soldCount: number;
}

interface FlashSaleSectionProps {
  title: string;
  expiresAt: string; // ISO string จาก server
  items: FlashSaleCardItem[];
}

function getTimeLeft(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, hours, minutes, seconds };
}

export function FlashSaleSection({ title, expiresAt, items }: FlashSaleSectionProps) {
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(expiresAt));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeLeft(expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  if (items.length === 0 || timeLeft.diff <= 0) return null;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section className="rounded-2xl border border-amber-500/30 bg-zinc-900 p-5 text-white shadow-lg">
      {/* Header + Countdown */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
            <Zap className="h-5 w-5 fill-current" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-amber-400">{title}</h2>
            <p className="text-xs text-zinc-400">ดีลพิเศษจำนวนจำกัด หมดแล้วหมดเลย</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm font-mono font-semibold">
          <span className="text-xs text-zinc-400 mr-1">สิ้นสุดใน</span>
          <span className="rounded bg-zinc-800 px-2 py-1 text-amber-400">{pad(timeLeft.hours)}</span>
          <span>:</span>
          <span className="rounded bg-zinc-800 px-2 py-1 text-amber-400">{pad(timeLeft.minutes)}</span>
          <span>:</span>
          <span className="rounded bg-zinc-800 px-2 py-1 text-amber-400">{pad(timeLeft.seconds)}</span>
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const discountPercent =
            item.originalPrice > 0
              ? Math.round(((item.originalPrice - item.salePrice) / item.originalPrice) * 100)
              : 0;
          const soldPercent = Math.min(100, Math.round((item.soldCount / item.stockLimit) * 100));
          const isSoldOut = item.soldCount >= item.stockLimit;

          return (
            <Link
              key={item.productId}
              href={`/products/${item.slug}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/70 transition hover:border-amber-500/50"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-zinc-800">
                <img
                  src={item.image || "https://placehold.co/500x500?text=VoltCraft"}
                  alt={item.name}
                  className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-105"
                />
                {discountPercent > 0 && (
                  <span className="absolute left-2 top-2 rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                    -{discountPercent}%
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                <h3 className="line-clamp-2 text-sm font-medium text-zinc-100 group-hover:text-amber-400">
                  {item.name}
                </h3>

                <div className="mt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-bold text-amber-400">
                      ฿{item.salePrice.toLocaleString()}
                    </span>
                    {item.originalPrice > item.salePrice && (
                      <span className="text-xs text-zinc-500 line-through">
                        ฿{item.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* Quota Progress Bar */}
                  <div className="mt-2">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all"
                        style={{ width: `${soldPercent}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {isSoldOut
                        ? "สิทธิ์เต็มแล้ว"
                        : `ขายแล้ว ${item.soldCount}/${item.stockLimit} ชิ้น`}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}