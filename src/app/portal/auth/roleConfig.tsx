import { Shield, Store, Package, ShoppingBag } from "lucide-react";
import type { Role, RoleConfig } from "./types";

export const ROLE_CONFIG: Record<Role, RoleConfig> = {
  customer: {
    id: "customer",
    title: "หน้าร้านค้า",
    subtitle: "ช้อปปิ้งส่วนตัว",
    description:
      "เลือกซื้อเครื่องใช้ไฟฟ้า สั่งติดตั้งถึงบ้าน และติดตามคำสั่งซื้อของคุณ",
    permissions: [
      "เลือกซื้อสินค้า",
      "เลือกบริการติดตั้ง",
      "ดูการรับประกันสินค้า",
    ],
    destination: "/",
    icon: <Store size={24} />,
    badgeClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    iconClass: "bg-emerald-500/15 text-emerald-300",
    buttonClass:
      "bg-emerald-500 text-slate-950 hover:bg-emerald-400",
    features: [
      "สินค้า",
      "คำสั่งซื้อของฉัน",
      "การรับประกัน",
    ],
  },

  sales: {
    id: "sales",
    title: "ระบบฝ่ายขาย",
    subtitle: "ฝ่ายขาย",
    description:
      "ตรวจสอบคำสั่งซื้อของลูกค้า จัดการสินค้า และโปรโมชัน",
    permissions: [
      "ตรวจสอบคำสั่งซื้อ",
      "จัดการสินค้า",
      "ตั้งราคาโปรโมชัน",
    ],
    destination: "/portal/sales",
    icon: <ShoppingBag size={24} />,
    badgeClass:
      "border-blue-500/40 bg-blue-500/15 text-blue-300",
    iconClass: "bg-blue-500/15 text-blue-300",
    buttonClass: "bg-blue-500 text-white hover:bg-blue-400",
    features: [
      "คำสั่งซื้อ",
      "สินค้า",
      "โปรโมชัน",
    ],
  },

  warehouse: {
    id: "warehouse",
    title: "ระบบคลังสินค้า",
    subtitle: "คลังสินค้า",
    description:
      "จัดการสต็อก สแกนบาร์โค้ด และเตรียมจัดส่งสินค้า",
    permissions: [
      "สแกนหมายเลขเครื่อง",
      "แพ็กและจัดส่งคำสั่งซื้อ",
      "จัดการสต็อกสินค้า",
    ],
    destination: "/portal/warehouse",
    icon: <Package size={24} />,
    badgeClass:
      "border-amber-500/40 bg-amber-500/15 text-amber-300",
    iconClass: "bg-amber-500/15 text-amber-300",
    buttonClass:
      "bg-amber-500 text-slate-950 hover:bg-amber-400",
    features: [
      "สต็อกสินค้า",
      "เตรียมจัดส่ง",
      "สแกนบาร์โค้ด",
    ],
  },

  admin: {
    id: "admin",
    title: "ผู้ดูแลระบบ",
    subtitle: "ดูแลระบบ",
    description:
      "ดูแลภาพรวมระบบ สิทธิ์ผู้ใช้ และความปลอดภัย",
    permissions: [
      "ดูแลระบบ",
      "กำหนดสิทธิ์ผู้ใช้",
      "ตรวจประวัติการใช้งาน",
    ],
    destination: "/portal/admin",
    icon: <Shield size={24} />,
    badgeClass:
      "border-purple-500/40 bg-purple-500/15 text-purple-300",
    iconClass: "bg-purple-500/15 text-purple-300",
    buttonClass:
      "bg-purple-500 text-white hover:bg-purple-400",
    features: [
      "ผู้ใช้",
      "สิทธิ์การเข้าถึง",
      "ประวัติการใช้งาน",
    ],
  },
};
