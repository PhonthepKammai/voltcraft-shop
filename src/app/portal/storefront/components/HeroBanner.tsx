import { Truck, Wrench, ShieldCheck, Banknote } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD } from "../constants";
import { useCatalog } from "../catalogContext";
import { formatBaht } from "../pricing";
import { discountPercent } from "../th";


const PERKS = [
  { icon: Truck, label: "ส่งฟรี", detail: `เมื่อซื้อครบ ${formatBaht(FREE_SHIPPING_THRESHOLD)}` },
  { icon: Wrench, label: "ติดตั้งโดยช่าง", detail: "นัดวันติดตั้งได้" },
  { icon: ShieldCheck, label: "รับประกันสูงสุด 5 ปี", detail: "สินค้าแท้จากแบรนด์" },
  { icon: Banknote, label: "เก็บเงินปลายทาง", detail: "ไม่ต้องจ่ายออนไลน์" },
];

export default function HeroBanner() {
  const { products } = useCatalog();
  const maxDiscount = Math.max(0, ...products.map(discountPercent));
  return (
    <section aria-label="โปรโมชัน" className="space-y-3">
      <div className="grid gap-1.5 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-sm bg-gradient-to-br from-ink via-[#2a0a0d] to-brand p-6 text-white md:col-span-2 md:min-h-[235px]">
          <p className="text-sm font-medium uppercase tracking-widest text-white/80">VoltCraft Official Store</p>
          <h2 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
            เครื่องใช้ไฟฟ้าลดสูงสุด {maxDiscount}%
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/90">
            แอร์ ตู้เย็น เครื่องซักผ้า และของใช้ในครัว ส่งถึงบ้านพร้อมบริการติดตั้งโดยช่างมืออาชีพ
          </p>
          <a
            href="#products"
            className="mt-5 inline-flex rounded-sm bg-white px-5 py-2 text-sm font-medium text-brand shadow-sm hover:bg-brand-soft"
          >
            ช้อปเลย
          </a>
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-48 w-48 rounded-full bg-white/15" />
          <div className="pointer-events-none absolute -top-12 right-24 h-32 w-32 rounded-full bg-white/10" />
        </div>
        <div className="grid grid-cols-2 gap-1.5 md:grid-cols-1">
          <div className="rounded-sm bg-gradient-to-br from-brand to-brand-dark p-4 text-white">
            <p className="text-xs text-white/90">ไม่ต้องใช้โค้ด</p>
            <p className="mt-1 text-lg font-bold leading-tight">ราคาพิเศษแสดงในหน้าสินค้าแล้ว</p>
          </div>
          <div className="rounded-sm bg-gradient-to-br from-ink-2 to-[#3a0d12] p-4 text-white">
            <p className="text-xs text-white/90">บริการหลังการขาย</p>
            <p className="mt-1 text-lg font-bold leading-tight">ติดตามสถานะคำสั่งซื้อได้ทุกเมื่อ</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-sm bg-white p-3 sm:grid-cols-4">
        {PERKS.map(({ icon: Icon, label, detail }) => (
          <div key={label} className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-slate-800">{label}</span>
              <span className="block truncate text-xs text-slate-500">{detail}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
