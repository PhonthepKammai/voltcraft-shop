import "server-only";
import { z } from "zod";
import type { AddressDocument, UserDocument } from "./db";

/**
 * "My account" data: profile fields, embedded delivery addresses and password
 * rules. Everything is read from and written to the signed-in user's own
 * document in the `users` collection.
 */

export const MAX_ADDRESSES = 5;

const phone = z.string().trim().regex(/^[0-9+\-\s()]{9,20}$/, "กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง");

export const profileSchema = z.object({
  name: z.string().trim().min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร").max(100),
  phone: z.union([z.literal(""), phone]),
  installWindow: z.enum(["morning", "afternoon", "evening"]),
  notifyLine: z.boolean(),
  notifySms: z.boolean(),
});

export const addressSchema = z.object({
  label: z.enum(["home", "condo", "office"]),
  fullName: z.string().trim().min(2, "กรุณากรอกชื่อผู้รับ").max(100),
  phone,
  addressLine: z.string().trim().min(5, "กรุณากรอกที่อยู่ให้ครบ").max(300),
  district: z.string().trim().min(2, "กรุณากรอกเขต/อำเภอ").max(100),
  province: z.string().trim().min(2, "กรุณากรอกจังหวัด").max(100),
  postalCode: z.string().trim().regex(/^\d{5}$/, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"),
  floor: z.string().trim().max(20),
  hasElevator: z.boolean(),
  note: z.string().trim().max(300),
  isDefault: z.boolean(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().max(200).optional(),
  newPassword: z
    .string()
    .min(8, "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร")
    .refine((v) => new TextEncoder().encode(v).length <= 72, "รหัสผ่านยาวเกินไป"),
});

export function firstMessage(error: z.ZodError) {
  const m = error.issues[0]?.message ?? "";
  return m && !/^(Invalid|Too|Expected)/.test(m) ? m : "ข้อมูลไม่ถูกต้อง";
}

export interface AccountView {
  profile: {
    name: string;
    email: string;
    phone: string;
    joinedAt: string;
    hasPassword: boolean;
    googleLinked: boolean;
    installWindow: "morning" | "afternoon" | "evening";
    notifyLine: boolean;
    notifySms: boolean;
  };
  addresses: AddressDocument[];
}

export function toAccountView(user: UserDocument): AccountView {
  return {
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      joinedAt: (user.createdAt ?? new Date()).toISOString(),
      hasPassword: Boolean(user.passwordHash),
      googleLinked: Boolean(user.googleId),
      installWindow: user.preferences?.installWindow ?? "morning",
      notifyLine: user.preferences?.notifyLine ?? true,
      notifySms: user.preferences?.notifySms ?? false,
    },
    addresses: user.addresses ?? [],
  };
}

/** Keeps exactly one default address (the first one if none is marked). */
export function normalizeDefault(addresses: AddressDocument[], preferId?: string) {
  if (addresses.length === 0) return addresses;
  const target = preferId ?? addresses.find((a) => a.isDefault)?.id ?? addresses[0].id;
  return addresses.map((a) => ({ ...a, isDefault: a.id === target }));
}
