"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, LogOut, Package, Pencil, Plus, Search, Store, Trash2 } from "lucide-react";
import ProductImage from "../storefront/components/ui/ProductImage";
import { formatBaht } from "../storefront/pricing";
import type { AdminProductView } from "@/lib/adminProducts";
import ProductFormModal, { type CategoryOption, type ProductFormValues } from "./ProductFormModal";

const LOW_STOCK = 5;

type StatusFilter = "all" | "active" | "hidden" | "low";

async function readJson<T>(res: Response): Promise<T & { message?: string }> {
  return (await res.json().catch(() => ({}))) as T & { message?: string };
}

/** Admin page: list, add, edit, hide and delete products stored in MongoDB. */
export default function AdminProductsClient({ userName }: { userName: string }) {
  const [products, setProducts] = useState<AdminProductView[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editing, setEditing] = useState<AdminProductView | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminProductView | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const router = useRouter();

  const showToast = useCallback((text: string, error = false) => {
    setToast({ text, error });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 2600);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await readJson<{ products: AdminProductView[]; categories: CategoryOption[] }>(res);
      if (!res.ok) throw new Error(data.message || "โหลดรายการสินค้าไม่สำเร็จ");
      setProducts(data.products);
      setCategories(data.categories);
      setLoadState("ready");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "โหลดรายการสินค้าไม่สำเร็จ");
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void load();
  }, [load]);

  const replaceProduct = (product: AdminProductView) =>
    setProducts((prev) => {
      const exists = prev.some((p) => p.sku === product.sku);
      const next = exists ? prev.map((p) => (p.sku === product.sku ? product : p)) : [...prev, product];
      return next.sort((a, b) => a.sku.localeCompare(b.sku));
    });

  /** PATCH a few fields (quick edits from the list). */
  const patch = async (sku: string, body: Record<string, unknown>, okText: string) => {
    setBusySku(sku);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(sku)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await readJson<{ product: AdminProductView }>(res);
      if (!res.ok) throw new Error(data.message || "บันทึกไม่สำเร็จ");
      replaceProduct(data.product);
      showToast(okText);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "บันทึกไม่สำเร็จ", true);
      return false;
    } finally {
      setBusySku(null);
    }
  };

  const saveForm = async (values: ProductFormValues, sku: string | null) => {
    const res = await fetch(sku ? `/api/admin/products/${encodeURIComponent(sku)}` : "/api/admin/products", {
      method: sku ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sku ? { ...values, sku: undefined } : values),
    });
    const data = await readJson<{ product: AdminProductView }>(res);
    if (!res.ok) throw new Error(data.message || "บันทึกไม่สำเร็จ");
    replaceProduct(data.product);
    setEditing(null);
    showToast(sku ? `บันทึกการแก้ไข ${data.product.sku} แล้ว` : `เพิ่มสินค้า ${data.product.sku} แล้ว`);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const sku = deleting.sku;
    setBusySku(sku);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(sku)}`, { method: "DELETE" });
      const data = await readJson<object>(res);
      if (!res.ok) throw new Error(data.message || "ลบไม่สำเร็จ");
      setProducts((prev) => prev.filter((p) => p.sku !== sku));
      showToast(`ลบสินค้า ${sku} แล้ว`);
      setDeleting(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "ลบไม่สำเร็จ", true);
    } finally {
      setBusySku(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (statusFilter === "active" && p.status !== "active") return false;
      if (statusFilter === "hidden" && p.status !== "hidden") return false;
      if (statusFilter === "low" && p.stock > LOW_STOCK) return false;
      if (!q) return true;
      return [p.sku, p.name, p.modelCode, p.categoryName].some((v) => v.toLowerCase().includes(q));
    });
  }, [products, search, categoryFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: products.length,
      active: products.filter((p) => p.status === "active").length,
      hidden: products.filter((p) => p.status === "hidden").length,
      low: products.filter((p) => p.stock <= LOW_STOCK).length,
    }),
    [products]
  );

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/portal/auth");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-10 text-slate-900">
      <header className="sticky top-0 z-30 bg-gradient-to-b from-ink to-ink-2 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">
              Volt<span className="text-brand">Craft</span> <span className="text-sm font-normal text-white/70">ผู้ดูแลระบบ</span>
            </p>
            <p className="truncate text-xs text-white/60">เข้าสู่ระบบเป็น {userName}</p>
          </div>
          <nav className="flex shrink-0 items-center gap-1 text-sm">
            <Link href="/" className="flex items-center gap-1 rounded-sm px-2.5 py-2 hover:bg-white/10">
              <Store className="h-4 w-4" /> <span className="hidden sm:inline">หน้าร้าน</span>
            </Link>
            <button type="button" onClick={signOut} className="flex items-center gap-1 rounded-sm px-2.5 py-2 hover:bg-white/10">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">ออกจากระบบ</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-3 px-2 py-4 sm:px-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-medium">
              <Package className="h-5 w-5 text-brand" /> จัดการสินค้า
            </h1>
            <p className="text-xs text-slate-500">ข้อมูลทั้งหมดอ่าน/เขียนที่ MongoDB collection <code className="font-mono">products</code> — แก้แล้วหน้าร้านเปลี่ยนทันที</p>
          </div>
          <button
            type="button"
            onClick={() => setEditing("new")}
            disabled={categories.length === 0}
            className="flex items-center gap-1.5 rounded-sm bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-dark disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> เพิ่มสินค้า
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ["all", "สินค้าทั้งหมด", stats.total],
              ["active", "แสดงในร้าน", stats.active],
              ["hidden", "ซ่อนอยู่", stats.hidden],
              ["low", `สต็อกเหลือ ≤ ${LOW_STOCK}`, stats.low],
            ] as const
          ).map(([key, label, value]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              aria-pressed={statusFilter === key}
              className={`rounded-sm border bg-white p-3 text-left transition ${
                statusFilter === key ? "border-brand ring-1 ring-brand" : "border-transparent hover:border-slate-200"
              }`}
            >
              <p className="text-xs text-slate-500">{label}</p>
              <p className={`text-2xl font-medium ${key === "low" && value > 0 ? "text-brand" : ""}`}>{value}</p>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 rounded-sm bg-white p-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">ค้นหาสินค้า</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อ, SKU หรือรหัสรุ่น"
              className="w-full rounded-sm border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
            />
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="กรองตามหมวดหมู่"
            className="rounded-sm border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {loadState === "loading" && <p className="rounded-sm bg-white p-6 text-center text-sm text-slate-500">กำลังโหลดสินค้า…</p>}
        {loadState === "error" && (
          <div role="alert" className="rounded-sm bg-white p-6 text-center text-sm">
            <p className="text-brand">{loadError}</p>
            <button type="button" onClick={() => void load()} className="mt-3 rounded-sm border border-slate-300 px-4 py-2 hover:border-brand">
              ลองอีกครั้ง
            </button>
          </div>
        )}
        {loadState === "ready" && filtered.length === 0 && (
          <p className="rounded-sm bg-white p-6 text-center text-sm text-slate-500">
            {products.length === 0 ? "ยังไม่มีสินค้า — กด \"เพิ่มสินค้า\" หรือรัน npm run seed" : "ไม่พบสินค้าที่ตรงกับเงื่อนไข"}
          </p>
        )}

        {loadState === "ready" && filtered.length > 0 && (
          <>
            <p className="px-1 text-xs text-slate-500">แสดง {filtered.length} จาก {products.length} รายการ • แก้ราคา/สต็อกในช่องได้เลย แล้วกด Enter หรือคลิกออก</p>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-sm bg-white md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 font-normal">สินค้า</th>
                    <th className="px-3 py-2.5 font-normal">หมวดหมู่</th>
                    <th className="px-3 py-2.5 font-normal">ราคาขาย (฿)</th>
                    <th className="px-3 py-2.5 font-normal">สต็อก</th>
                    <th className="px-3 py-2.5 font-normal">สถานะ</th>
                    <th className="px-3 py-2.5 text-right font-normal">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => (
                    <tr key={p.sku} className={p.status === "hidden" ? "bg-slate-50/70 text-slate-500" : ""}>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <ProductImage product={{ id: p.sku, image: p.image, modelCode: p.modelCode }} alt={p.name} small className="h-12 w-12 shrink-0 border border-slate-200" />
                          <div className="min-w-0">
                            <p className="line-clamp-1 max-w-xs">{p.name}</p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {p.sku} • {p.modelCode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs">{p.categoryName}</td>
                      <td className="px-3 py-2.5">
                        <QuickNumber
                          label={`ราคาขาย ${p.sku}`}
                          value={p.price}
                          min={1}
                          disabled={busySku === p.sku}
                          onSave={(price) => patch(p.sku, { price }, `อัปเดตราคา ${p.sku} เป็น ${formatBaht(price)} แล้ว`)}
                        />
                        {p.originalPrice > p.price && <p className="mt-0.5 text-[11px] text-slate-400 line-through">{formatBaht(p.originalPrice)}</p>}
                      </td>
                      <td className="px-3 py-2.5">
                        <QuickNumber
                          label={`สต็อก ${p.sku}`}
                          value={p.stock}
                          min={0}
                          warn={p.stock <= LOW_STOCK}
                          disabled={busySku === p.sku}
                          onSave={(stock) => patch(p.sku, { stock }, `อัปเดตสต็อก ${p.sku} เป็น ${stock} ชิ้นแล้ว`)}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusToggle product={p} disabled={busySku === p.sku} onToggle={(status) => patch(p.sku, { status }, status === "active" ? `แสดง ${p.sku} ในร้านแล้ว` : `ซ่อน ${p.sku} จากร้านแล้ว`)} />
                      </td>
                      <td className="px-3 py-2.5">
                        <RowActions onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="space-y-2 md:hidden">
              {filtered.map((p) => (
                <li key={p.sku} className={`rounded-sm bg-white p-3 ${p.status === "hidden" ? "opacity-75" : ""}`}>
                  <div className="flex gap-3">
                    <ProductImage product={{ id: p.sku, image: p.image, modelCode: p.modelCode }} alt={p.name} small className="h-16 w-16 shrink-0 border border-slate-200" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm">{p.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {p.sku} • {p.categoryName}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <div>
                      ราคาขาย (฿)
                      <QuickNumber label={`ราคาขาย ${p.sku}`} value={p.price} min={1} disabled={busySku === p.sku} onSave={(price) => patch(p.sku, { price }, `อัปเดตราคา ${p.sku} แล้ว`)} />
                    </div>
                    <div>
                      สต็อก
                      <QuickNumber label={`สต็อก ${p.sku}`} value={p.stock} min={0} warn={p.stock <= LOW_STOCK} disabled={busySku === p.sku} onSave={(stock) => patch(p.sku, { stock }, `อัปเดตสต็อก ${p.sku} แล้ว`)} />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <StatusToggle product={p} disabled={busySku === p.sku} onToggle={(status) => patch(p.sku, { status }, status === "active" ? `แสดง ${p.sku} แล้ว` : `ซ่อน ${p.sku} แล้ว`)} />
                    <RowActions onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {editing && (
        <ProductFormModal
          product={editing === "new" ? null : editing}
          categories={categories}
          existingSkus={products.map((p) => p.sku)}
          onClose={() => setEditing(null)}
          onSave={saveForm}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div className="w-full max-w-sm rounded-t-lg bg-white p-5 sm:rounded-sm">
            <h2 id="delete-title" className="text-lg font-medium">ลบสินค้านี้?</h2>
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-mono">{deleting.sku}</span> — {deleting.name}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              สินค้าจะถูกลบออกจาก collection products ทันที ส่วนคำสั่งซื้อเก่ายังแสดงชื่อและราคาเดิมได้ เพราะเก็บสำเนาไว้ในออเดอร์ (ถ้าแค่ไม่อยากขาย ใช้ &quot;ซ่อน&quot; แทน)
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setDeleting(null)} className="flex-1 rounded-sm border border-slate-300 py-2.5 text-sm hover:bg-slate-50">
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={busySku === deleting.sku}
                className="flex-1 rounded-sm bg-brand py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busySku === deleting.sku ? "กำลังลบ…" : "ลบสินค้า"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-sm px-4 py-2.5 text-sm text-white shadow-lg ${toast.error ? "bg-brand" : "bg-ink"}`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

/** A number box that saves when the admin presses Enter or leaves the box. */
function QuickNumber({
  label,
  value,
  min,
  warn = false,
  disabled,
  onSave,
}: {
  label: string;
  value: number;
  min: number;
  warn?: boolean;
  disabled?: boolean;
  onSave: (value: number) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);
  if (lastValue !== value) {
    // The saved value changed (after a save or reload): show it.
    setLastValue(value);
    setDraft(String(value));
  }
  const commit = async () => {
    const next = Math.floor(Number(draft));
    if (draft.trim() === "" || !Number.isFinite(next) || next < min) {
      setDraft(String(value));
      return;
    }
    if (next === value) return;
    const ok = await onSave(next);
    if (!ok) setDraft(String(value));
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      min={min}
      value={draft}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setDraft(String(value));
      }}
      className={`mt-0.5 w-full max-w-[7.5rem] rounded-sm border px-2 py-1.5 text-sm outline-none focus:border-brand disabled:opacity-60 ${
        warn ? "border-brand/50 bg-brand-soft text-brand-dark" : "border-slate-300 text-slate-900"
      }`}
    />
  );
}

function StatusToggle({
  product,
  disabled,
  onToggle,
}: {
  product: AdminProductView;
  disabled?: boolean;
  onToggle: (status: "active" | "hidden") => void;
}) {
  const active = product.status === "active";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggle(active ? "hidden" : "active")}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs disabled:opacity-60 ${
        active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
      }`}
      title={active ? "กดเพื่อซ่อนจากหน้าร้าน" : "กดเพื่อแสดงในหน้าร้าน"}
    >
      {active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {active ? "แสดงอยู่" : "ซ่อนอยู่"}
    </button>
  );
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <button type="button" onClick={onEdit} className="flex items-center gap-1 rounded-sm border border-slate-300 px-2.5 py-1.5 text-xs hover:border-brand hover:text-brand">
        <Pencil className="h-3.5 w-3.5" /> แก้ไข
      </button>
      <button type="button" onClick={onDelete} className="flex items-center gap-1 rounded-sm border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 hover:border-brand hover:text-brand">
        <Trash2 className="h-3.5 w-3.5" /> ลบ
      </button>
    </div>
  );
}
