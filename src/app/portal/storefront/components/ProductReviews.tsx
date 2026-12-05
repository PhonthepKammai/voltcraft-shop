import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Bot, Star, BadgeCheck } from "lucide-react";
// import { botSummary, REVIEW_COMMENT_MAX, REVIEW_COMMENT_MIN, sampleReviews, summarize, type ReviewView } from "../reviews";
import type { ApplianceProduct } from "../types";

interface ProductReviewsProps {
  product: ApplianceProduct;
  /** Called after the customer saves a review, so card ratings can refresh. */
  onReviewSaved?: () => void;
}

type Filter = "all" | 1 | 2 | 3 | 4 | 5 | "real" | "bot";

function Stars({ value, size = "h-3.5 w-3.5" }: { value: number; size?: string }) {
  return (
    <span className="flex" aria-label={`${value} ดาว`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${size} ${i <= Math.round(value) ? "fill-brand text-brand" : "fill-slate-200 text-slate-200"}`} />
      ))}
    </span>
  );
}

export default function ProductReviews({ product, onReviewSaved }: ProductReviewsProps) {
  const samples = useMemo(() => sampleReviews(product), [product]);
  const [realReviews, setRealReviews] = useState<ReviewView[]>([]);
  const [viewer, setViewer] = useState<{ signedIn: boolean; hasPurchased: boolean }>({ signedIn: false, hasPurchased: false });
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { reviews: ReviewView[]; viewer: { signedIn: boolean; hasPurchased: boolean } };
      setRealReviews(data.reviews);
      setViewer(data.viewer);
      const mine = data.reviews.find((r) => r.isMine);
      if (mine) {
        setMyRating(mine.rating);
        setMyComment(mine.comment);
      }
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [product.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  const all = useMemo(() => [...realReviews, ...samples], [realReviews, samples]);
  const stats = summarize(all);
  const shown = all.filter((r) =>
    filter === "all" ? true : filter === "real" ? !r.isSample : filter === "bot" ? r.isSample : r.rating === filter
  );
  const hasMine = realReviews.some((r) => r.isMine);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (myComment.trim().length < REVIEW_COMMENT_MIN) {
      setFormMessage({ ok: false, text: `กรุณาเขียนความคิดเห็นอย่างน้อย ${REVIEW_COMMENT_MIN} ตัวอักษร` });
      return;
    }
    setSaving(true);
    setFormMessage(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, rating: myRating, comment: myComment.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setFormMessage({ ok: false, text: data.message ?? "บันทึกรีวิวไม่สำเร็จ" });
        return;
      }
      setFormMessage({ ok: true, text: hasMine ? "แก้ไขรีวิวแล้ว" : "ขอบคุณสำหรับรีวิว!" });
      await load();
      onReviewSaved?.();
    } catch {
      setFormMessage({ ok: false, text: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" });
    } finally {
      setSaving(false);
    }
  };

  const filterButton = (value: Filter, label: string) => (
    <button
      key={String(value)}
      type="button"
      onClick={() => setFilter(value)}
      className={`h-8 rounded-sm border bg-white px-3 text-xs ${filter === value ? "border-brand text-brand" : "border-slate-200 text-slate-700"}`}
    >
      {label}
    </button>
  );

  return (
    <section aria-label="คะแนนของสินค้า" className="mt-6">
      <h3 className="bg-[#fafafa] px-3 py-2 text-sm font-medium uppercase text-slate-800">คะแนนของสินค้า</h3>

      <div className="mt-3 flex flex-col gap-4 rounded-sm border border-red-100 bg-brand-soft p-4 sm:flex-row sm:items-center">
        <div className="shrink-0 text-center sm:w-32">
          <p className="text-brand"><span className="text-3xl">{stats.average.toFixed(1)}</span> เต็ม 5</p>
          <div className="mt-1 flex justify-center"><Stars value={stats.average} size="h-4 w-4" /></div>
          <p className="mt-1 text-xs text-slate-500">{stats.count} รีวิว</p>
        </div>
        {/* <div className="flex flex-wrap gap-2">
          {filterButton("all", "ทั้งหมด")}
          {([5, 4, 3, 2, 1] as const).map((s) => filterButton(s, `${s} ดาว (${stats.byStar[s]})`))}
          {filterButton("real", `จากผู้ซื้อจริง (${realReviews.length})`)}
          {filterButton("bot", `ตัวอย่างจากบอท (${samples.length})`)}
        </div> */}
      </div>

      {/* Review bot summary */}
      <div className="mt-3 flex items-start gap-3 rounded-sm border border-slate-200 bg-white p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
          <Bot className="h-5 w-5" />
        </span>
        <div className="text-sm">
          <p className="font-medium text-slate-900">VoltBot สรุปรีวิว <span className="ml-1 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-normal text-slate-500">สรุปอัตโนมัติ</span></p>
          <p className="mt-0.5 text-slate-600">{botSummary(all)}</p>
        </div>
      </div>

      {/* Write a review */}
      <div className="mt-3 rounded-sm border border-slate-200 p-3 text-sm">
        {!viewer.signedIn ? (
          <p className="text-slate-600">
            <Link href={`/portal/auth?next=${encodeURIComponent("/")}`} className="text-brand hover:underline">เข้าสู่ระบบ</Link>{" "}
            เพื่อเขียนรีวิวสินค้าที่คุณเคยสั่งซื้อ
          </p>
        ) : !viewer.hasPurchased ? (
          <p className="text-slate-600">รีวิวได้เฉพาะสินค้าที่คุณเคยสั่งซื้อ สั่งซื้อสินค้านี้แล้วกลับมาเขียนรีวิวได้เลย</p>
        ) : (
          <form onSubmit={submit} className="space-y-2">
            <p className="font-medium text-slate-900">{hasMine ? "แก้ไขรีวิวของคุณ" : "เขียนรีวิวของคุณ"}</p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="ให้คะแนน">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" role="radio" aria-checked={myRating === i} aria-label={`${i} ดาว`}
                  onClick={() => setMyRating(i)} className="p-0.5">
                  <Star className={`h-6 w-6 ${i <= myRating ? "fill-brand text-brand" : "fill-slate-200 text-slate-200"}`} />
                </button>
              ))}
            </div>
            <textarea
              value={myComment}
              onChange={(e) => setMyComment(e.target.value)}
              maxLength={REVIEW_COMMENT_MAX}
              rows={3}
              placeholder="เล่าประสบการณ์การใช้งานสินค้านี้..."
              aria-label="ความคิดเห็น"
              className="w-full resize-none rounded-sm border border-slate-300 p-2 outline-none focus:border-slate-500"
            />
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs ${formMessage ? (formMessage.ok ? "text-emerald-600" : "text-red-600") : "text-slate-400"}`}>
                {formMessage?.text ?? `${myComment.length}/${REVIEW_COMMENT_MAX}`}
              </span>
              <button type="submit" disabled={saving} className="h-9 rounded-sm bg-brand px-5 text-white hover:bg-brand-dark disabled:opacity-60">
                {saving ? "กำลังบันทึก..." : hasMine ? "บันทึกการแก้ไข" : "ส่งรีวิว"}
              </button>
            </div>
          </form>
        )}
      </div>

      {loadError && <p className="mt-2 text-xs text-red-600">โหลดรีวิวจากลูกค้าไม่สำเร็จ แสดงเฉพาะรีวิวตัวอย่าง</p>}

      <ul className="mt-2 divide-y divide-slate-100">
        {shown.length === 0 && <li className="py-8 text-center text-sm text-slate-500">ยังไม่มีรีวิวในหมวดนี้</li>}
        {shown.map((r) => (
          <li key={r.id} className="flex gap-3 py-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm ${r.isSample ? "bg-ink text-brand" : "bg-slate-200 text-slate-600"}`}>
              {r.isSample ? <Bot className="h-4 w-4" /> : r.authorName[0]?.toUpperCase()}
            </span>
            <div className="min-w-0 text-sm">
              <p className="flex flex-wrap items-center gap-2 text-xs text-slate-800">
                {r.authorName}
                {r.isSample ? (
                  <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">รีวิวตัวอย่างจากบอท</span>
                ) : (
                  <span className="flex items-center gap-0.5 rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">
                    <BadgeCheck className="h-3 w-3" /> ผู้ซื้อจริง
                  </span>
                )}
                {r.isMine && <span className="text-[10px] text-brand">(รีวิวของคุณ)</span>}
              </p>
              <div className="mt-1"><Stars value={r.rating} size="h-3 w-3" /></div>
              <p className="mt-1 text-[11px] text-slate-400">
                {new Date(r.createdAt).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}
              </p>
              {r.tags.length > 0 && (
                <p className="mt-1 flex flex-wrap gap-1">
                  {r.tags.map((t) => (
                    <span key={t} className="rounded-sm border border-slate-200 px-1.5 text-[10px] text-slate-500">{t}</span>
                  ))}
                </p>
              )}
              <p className="mt-1.5 whitespace-pre-line break-words text-slate-800">{r.comment}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
