import "server-only";
import { NextResponse } from "next/server";
import type { WithId } from "mongodb";
import { z } from "zod";
import { getCurrentUser } from "./auth";
import type { CategoryDocument, ProductDocument } from "./db";
import { isCrossSiteRequest } from "./orders";

/**
 * Admin product management: who may do it, what input is accepted, and how a
 * product document is shown in the admin page.
 */

export type AdminUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/**
 * Allows the request only for a signed-in user with the "admin" role (read from
 * the database on every request, not from the browser). Returns the user, or a
 * response to send back instead.
 */
export async function requireAdmin(request: Request): Promise<AdminUser | NextResponse> {
  if (request.method !== "GET" && isCrossSiteRequest(request)) {
    return NextResponse.json({ message: "คำขอไม่ถูกต้อง" }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  if (!user.roles.includes("admin")) {
    return NextResponse.json({ message: "เฉพาะผู้ดูแลระบบ (admin) เท่านั้น" }, { status: 403 });
  }
  return user;
}

/** Image URLs a product may use: a file in public/products, an uploaded image, or an https URL. */
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/products\/[\w.-]+$/.test(v) || /^\/api\/product-images\/[a-f0-9]{24}$/.test(v) || /^https:\/\/\S+$/.test(v), {
    message: "ลิงก์รูปไม่ถูกต้อง",
  });

const money = z.number().int().min(1).max(1_000_000);

/** Fields the admin form sends. SKU is only accepted when creating. */
export const productInputSchema = z.object({
  name: z.string().trim().min(2, "ชื่อสินค้าสั้นเกินไป").max(150),
  modelCode: z.string().trim().min(1, "กรุณาใส่รหัสรุ่น").max(40),
  category: z.string().trim().min(1, "กรุณาเลือกหมวดหมู่").max(40),
  price: money,
  originalPrice: z.number().int().min(0).max(1_000_000),
  stock: z.number().int().min(0).max(100_000),
  status: z.enum(["active", "hidden"]),
  image: imageUrl,
  description: z.string().trim().max(2000),
  badges: z.object({ tech: z.string().trim().max(40), service: z.string().trim().max(40) }),
  specs: z.object({
    primarySpec: z.string().trim().max(80),
    secondarySpec: z.string().trim().max(80),
    wattage: z.number().int().min(0).max(20_000),
    warrantyYears: z.number().int().min(0).max(30),
    inverter: z.boolean(),
    energyStar: z.boolean(),
    smartWifi: z.boolean(),
    ultraQuiet: z.boolean(),
  }),
});

export const createProductSchema = productInputSchema.extend({
  sku: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{2,39}$/, "รหัสสินค้า (SKU) ใช้ได้เฉพาะ a-z, 0-9 และ - ยาว 3–40 ตัว"),
});

/** A partial update: any subset of fields (for quick price/stock edits). */
export const updateProductSchema = productInputSchema
  .extend({
    badges: productInputSchema.shape.badges.partial(),
    specs: productInputSchema.shape.specs.partial(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "ไม่มีข้อมูลที่จะแก้ไข" });

export type ProductInput = z.infer<typeof productInputSchema>;

/** Turns the first zod problem into a Thai message for the form. */
export function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  const field = issue?.path.join(".") ?? "";
  const labels: Record<string, string> = {
    name: "ชื่อสินค้า",
    modelCode: "รหัสรุ่น",
    category: "หมวดหมู่",
    price: "ราคาขาย",
    originalPrice: "ราคาก่อนลด",
    stock: "จำนวนสต็อก",
    image: "รูปสินค้า",
    sku: "SKU",
  };
  const label = labels[field] ?? field;
  if (issue && issue.message && !issue.message.startsWith("Invalid") && !issue.message.startsWith("Too")) {
    return issue.message;
  }
  return label ? `ข้อมูล "${label}" ไม่ถูกต้อง` : "ข้อมูลไม่ถูกต้อง";
}

/** What the admin page shows for one product (all prices in baht). */
export interface AdminProductView {
  sku: string;
  name: string;
  modelCode: string;
  category: string;
  categoryName: string;
  price: number;
  originalPrice: number;
  stock: number;
  status: "active" | "hidden";
  image: string;
  description: string;
  badges: { tech: string; service: string };
  specs: ProductInput["specs"];
  updatedAt: string;
}

export function toAdminView(p: WithId<ProductDocument>, categories: Map<string, WithId<CategoryDocument>>): AdminProductView {
  const category = categories.get(p.categoryId.toString());
  return {
    sku: p.sku,
    name: p.name,
    modelCode: p.modelCode,
    category: category?.slug ?? "",
    categoryName: category?.name ?? "-",
    price: p.price,
    originalPrice: p.originalPrice,
    stock: p.stock,
    status: p.status,
    image: p.images?.[0] ?? "",
    description: p.description ?? "",
    badges: { tech: p.badges?.tech ?? "", service: p.badges?.service ?? "" },
    specs: {
      primarySpec: p.specs?.primarySpec ?? "",
      secondarySpec: p.specs?.secondarySpec ?? "",
      wattage: p.specs?.wattage ?? 0,
      warrantyYears: p.specs?.warrantyYears ?? 1,
      inverter: Boolean(p.specs?.inverter),
      energyStar: Boolean(p.specs?.energyStar),
      smartWifi: Boolean(p.specs?.smartWifi),
      ultraQuiet: Boolean(p.specs?.ultraQuiet),
    },
    updatedAt: (p.updatedAt ?? p.createdAt ?? new Date(0)).toISOString(),
  };
}
