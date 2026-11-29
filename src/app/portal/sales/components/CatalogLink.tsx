import Link from "next/link";
import { Database, ExternalLink } from "lucide-react";
import ProductImage from "../../storefront/components/ui/ProductImage";
import { formatBaht } from "../../storefront/pricing";
import type { ApplianceProduct } from "../../storefront/types";

/**
 * Read-only view of the real catalog (from /api/products). Adding, editing and
 * deleting products is done by an admin at /portal/admin.
 */
export default function CatalogLink({ products, error }: { products: ApplianceProduct[] | null; error: string }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold text-slate-900">สินค้าทั้งหมดเก็บใน MongoDB (collection products)</p>
            <p className="text-sm text-slate-500">ฝ่ายขายดูรายการและสต็อกได้ที่นี่ การเพิ่ม/แก้ไข/ลบสินค้าทำได้เฉพาะผู้ดูแลระบบ</p>
          </div>
        </div>
        <Link href="/portal/admin" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-600">
          ไปหน้าจัดการสินค้า <ExternalLink className="h-4 w-4" />
        </Link>
      </div>
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!products && !error && <p className="rounded-xl bg-white p-4 text-sm text-slate-500">กำลังโหลดสินค้า…</p>}
      {products && (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <li key={p.id} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <ProductImage product={p} alt={p.name} small className="h-14 w-14 shrink-0 rounded-lg" />
              <div className="min-w-0 text-sm">
                <p className="line-clamp-2 text-slate-900">{p.name}</p>
                <p className="font-mono text-[11px] text-slate-400">{p.id} • {p.modelCode}</p>
                <p className="mt-0.5">
                  <span className="font-semibold">{formatBaht(p.price)}</span>
                  <span className={`ml-2 text-xs ${p.stock <= 5 ? "text-red-600" : "text-slate-500"}`}>สต็อก {p.stock}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
