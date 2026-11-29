import { useEffect, useState } from "react";

interface CountdownProps {
  endsAt: string;
  clockOffsetMs?: number;
  /** "boxes" = black digit boxes (Flash Sale header); "text" = inline. */
  variant?: "boxes" | "text";
}

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0"));
}

export default function Countdown({ endsAt, clockOffsetMs = 0, variant = "boxes" }: CountdownProps) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now() + clockOffsetMs);
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [clockOffsetMs]);

  // Render placeholders until mounted, so server and browser HTML match.
  const [h, m, s] = now === null ? ["--", "--", "--"] : parts(Date.parse(endsAt) - now);
  if (variant === "text") return <span className="font-mono tabular-nums">{h}:{m}:{s}</span>;
  return (
    <span className="flex items-center gap-1" aria-label={`เหลือเวลา ${h} ชั่วโมง ${m} นาที ${s} วินาที`}>
      {[h, m, s].map((v, i) => (
        <span key={i} className="flex items-center gap-1">
          <span className="min-w-[26px] rounded-sm bg-ink px-1 py-0.5 text-center font-mono text-sm font-bold text-white tabular-nums">{v}</span>
          {i < 2 && <span className="font-bold text-ink">:</span>}
        </span>
      ))}
    </span>
  );
}
