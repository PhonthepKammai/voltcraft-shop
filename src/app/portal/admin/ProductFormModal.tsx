"use client";

import { useState } from "react";
import { ImageUp, X } from "lucide-react";
import ProductImage from "../storefront/components/ui/ProductImage";
import type { AdminProductView } from "@/lib/adminProducts";

export interface CategoryOption {
  slug: string;
  name: string;
}

/** What the form sends to /api/admin/products (all money in whole baht). */
export interface ProductFormValues {
  sku: string;
  name: string;
  modelCode: string;
  category: string;
  price: number;
  originalPrice: number;
  stock: number;
  status: "active" | "hidden";
  image: string;
  description: string;
  badges: { tech: string; service: string };
  specs: AdminProductView["specs"];
}

const FLAGS: Array<[keyof Pick<AdminProductView["specs"], "inverter" | "energyStar" | "smartWifi" | "ultraQuiet">, string]> = [
  ["inverter", "อินเวอร์เตอร์"],
  ["energyStar", "ประหยัดไฟเบอร์ 5"],
  ["smartWifi", "สั่งงานผ่าน Wi-Fi"],
  ["ultraQuiet", "เสียงเงียบ"],
];

function emptyValues(category: string): ProductFormValues {
  return {
    sku: "",
    name: "",
    modelCode: "",
    category,
    price: 0,
    originalPrice: 0,
    stock: 10,
    status: "active",
    image: "",
    description: "",
    badges: { tech: "", service: "Direct Warranty" },
    specs: {
      primarySpec: "",
      secondarySpec: "",
      wattage: 0,
      warrantyYears: 1,
      inverter: false,
      energyStar: false,
      smartWifi: false,
      ultraQuiet: false,
    },
  };
}

const inputClass = "mt-1 w-full rounded-sm border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

/** Add / edit form. `product` null means a new product. */
export default function ProductFormModal({
  product,
  categories,
  existingSkus,
  onClose,
  onSave,
}: {
  product: AdminProductView | null;
  categories: CategoryOption[];
  existingSkus: string[];
  onClose: () => void;
  onSave: (values: ProductFormValues, sku: string | null) => Promise<void>;
}) {
  const [values, setValues] = useState<ProductFormValues>(() =>
    product
      ? {
          sku: product.sku,
          name: product.name,
          modelCode: product.modelCode,
          category: product.category,
          price: product.price,
          originalPrice: product.originalPrice,
          stock: product.stock,
          status: product.status,
          image: product.image,
          description: product.description,
          badges: product.badges,
          specs: product.specs,
        }
      : emptyValues(categories[0]?.slug ?? "")
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const setSpec = <K extends keyof ProductFormValues["specs"]>(key: K, value: ProductFormValues["specs"][K]) =>
    setValues((v) => ({ ...v, specs: { ...v.specs, [key]: value } }));
  const num = (text: string) => (text === "" ? 0 : Math.max(0, Math.floor(Number(text)) || 0));

  const upload = async (file: File) => {
    setError("");
    if (file.size > 1_000_000) {
      setError("รูปต้องมีขนาดไม่เกิน 1 MB");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/product-images", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (!res.ok || !data.url) throw new Error(data.message || "อัปโหลดรูปไม่สำเร็จ");
      set("image", data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดรูปไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const sku = values.sku.trim().toLowerCase();
    if (!product) {
      if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(sku)) return setError("SKU ใช้ได้เฉพาะ a-z, 0-9 และ - ยาว 3–40 ตัว เช่น vc-ac-33");
      if (existingSkus.includes(sku)) return setError("มี SKU นี้อยู่แล้ว");
    }
    if (values.name.trim().length < 2) return setError("กรุณาใส่ชื่อสินค้า");
    if (!values.modelCode.trim()) return setError("กรุณาใส่รหัสรุ่น");
    if (!(values.price >= 1)) return setError("ราคาขายต้องมากกว่า 0 บาท");
    if (values.originalPrice > 0 && values.originalPrice < values.price) return setError("ราคาก่อนลดต้องไม่น้อยกว่าราคาขาย (หรือเว้นเป็น 0)");
    setSaving(true);
    try {
      await onSave({ ...values, sku }, product?.sku ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
      <form onSubmit={submit} className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-lg bg-white sm:rounded-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 id="product-form-title" className="text-lg font-medium">
            {product ? `แก้ไขสินค้า ${product.sku}` : "เพิ่มสินค้าใหม่"}
          </h2>
          <button type="button" onClick={onClose} aria-label="ปิด" className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-3 overflow-y-auto px-4 py-4 sm:grid-cols-2">
          <div className="flex gap-3 sm:col-span-2">
            <ProductImage product={{ id: values.sku || "new", image: values.image, modelCode: values.modelCode || "NEW" }} alt="ตัวอย่างรูปสินค้า" small className="h-24 w-24 shrink-0 border border-slate-200" />
            <div className="min-w-0 flex-1 text-sm">
              <span className="text-slate-600">รูปสินค้า</span>
              <label className={`mt-1 flex w-fit cursor-pointer items-center gap-1.5 rounded-sm border border-slate-300 px-3 py-2 text-xs hover:border-brand hover:text-brand ${uploading ? "opacity-60" : ""}`}>
                <ImageUp className="h-4 w-4" /> {uploading ? "กำลังอัปโหลด…" : "อัปโหลดรูป (PNG/JPG/WEBP ≤ 1 MB)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <input
                value={values.image}
                onChange={(e) => set("image", e.target.value)}
                placeholder="หรือใส่ลิงก์ เช่น /products/vc-ac-33.png"
                aria-label="ลิงก์รูปสินค้า"
                className={`${inputClass} text-xs`}
              />
            </div>
          </div>

          <label className="text-sm text-slate-600">
            SKU (รหัสสินค้า)
            <input
              value={values.sku}
              onChange={(e) => set("sku", e.target.value)}
              disabled={Boolean(product)}
              placeholder="เช่น vc-ac-33"
              className={`${inputClass} font-mono disabled:bg-slate-100`}
              required
            />
          </label>
          <label className="text-sm text-slate-600">
            รหัสรุ่น
            <input value={values.modelCode} onChange={(e) => set("modelCode", e.target.value)} placeholder="เช่น VC-ACP18K" className={`${inputClass} font-mono`} required />
          </label>
          <label className="text-sm text-slate-600 sm:col-span-2">
            ชื่อสินค้า
            <input value={values.name} onChange={(e) => set("name", e.target.value)} className={inputClass} required maxLength={150} />
          </label>
          <label className="text-sm text-slate-600">
            หมวดหมู่
            <select value={values.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            สถานะ
            <select value={values.status} onChange={(e) => set("status", e.target.value as ProductFormValues["status"])} className={inputClass}>
              <option value="active">แสดงในร้าน</option>
              <option value="hidden">ซ่อน (ไม่ขาย)</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            ราคาขาย (บาท)
            <input type="number" inputMode="numeric" min={1} value={values.price || ""} onChange={(e) => set("price", num(e.target.value))} className={inputClass} required />
          </label>
          <label className="text-sm text-slate-600">
            ราคาก่อนลด (บาท, ไม่บังคับ)
            <input type="number" inputMode="numeric" min={0} value={values.originalPrice || ""} onChange={(e) => set("originalPrice", num(e.target.value))} className={inputClass} />
          </label>
          <label className="text-sm text-slate-600">
            จำนวนในสต็อก
            <input type="number" inputMode="numeric" min={0} value={values.stock} onChange={(e) => set("stock", num(e.target.value))} className={inputClass} required />
          </label>
          <label className="text-sm text-slate-600">
            กำลังไฟ (วัตต์)
            <input type="number" inputMode="numeric" min={0} value={values.specs.wattage || ""} onChange={(e) => setSpec("wattage", num(e.target.value))} className={inputClass} />
          </label>
          <label className="text-sm text-slate-600">
            สเปกหลัก
            <input value={values.specs.primarySpec} onChange={(e) => setSpec("primarySpec", e.target.value)} placeholder="เช่น 12,000 BTU" className={inputClass} maxLength={80} />
          </label>
          <label className="text-sm text-slate-600">
            สเปกรอง
            <input value={values.specs.secondarySpec} onChange={(e) => setSpec("secondarySpec", e.target.value)} placeholder="เช่น SEER 22.5" className={inputClass} maxLength={80} />
          </label>
          <label className="text-sm text-slate-600">
            ป้ายเทคโนโลยี
            <input value={values.badges.tech} onChange={(e) => set("badges", { ...values.badges, tech: e.target.value })} placeholder="เช่น Inverter Gen-3" className={inputClass} maxLength={40} />
          </label>
          <label className="text-sm text-slate-600">
            รับประกัน (ปี)
            <input type="number" inputMode="numeric" min={0} max={30} value={values.specs.warrantyYears} onChange={(e) => setSpec("warrantyYears", Math.min(30, num(e.target.value)))} className={inputClass} />
          </label>
          <fieldset className="text-sm text-slate-600 sm:col-span-2">
            <legend>คุณสมบัติ</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {FLAGS.map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5 rounded-sm border border-slate-300 px-2.5 py-1.5 text-xs">
                  <input type="checkbox" checked={values.specs[key]} onChange={(e) => setSpec(key, e.target.checked)} className="accent-brand" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="text-sm text-slate-600 sm:col-span-2">
            รายละเอียดสินค้า
            <textarea value={values.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={2000} className={inputClass} />
          </label>
        </div>

        <div className="border-t border-slate-100 px-4 py-3">
          {error && (
            <p role="alert" className="mb-2 rounded-sm bg-brand-soft px-3 py-2 text-sm text-brand-dark">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-sm border border-slate-300 py-2.5 text-sm hover:bg-slate-50 sm:flex-none sm:px-6">
              ยกเลิก
            </button>
            <button type="submit" disabled={saving || uploading} className="flex-1 rounded-sm bg-brand py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60">
              {saving ? "กำลังบันทึก…" : product ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
