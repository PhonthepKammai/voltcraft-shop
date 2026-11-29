import VoltCraftLogo from "@/components/VoltCraftLogo";

const COLUMNS: Array<{ title: string; items: string[] }> = [
  { title: "บริการลูกค้า", items: ["ศูนย์ช่วยเหลือ", "วิธีการสั่งซื้อ", "การจัดส่งและติดตั้ง", "การคืนสินค้าและคืนเงิน", "ติดต่อเรา"] },
  { title: "เกี่ยวกับ VoltCraft", items: ["เกี่ยวกับเรา", "นโยบายความเป็นส่วนตัว", "เงื่อนไขการให้บริการ", "การรับประกันสินค้า"] },
  { title: "การชำระเงิน", items: ["เก็บเงินปลายทาง", "โอนเงินผ่านธนาคาร"] },
  { title: "บริการจัดส่ง", items: ["ทีมจัดส่ง VoltCraft", "นัดวันติดตั้งกับช่าง"] },
];

export default function FooterAssurance() {
  return (
    <footer className="mt-8 border-t-4 border-brand bg-[#fbfbfb] text-slate-600">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 text-sm md:grid-cols-5">
        <div className="col-span-2 md:col-span-1">
          <VoltCraftLogo />
          <p className="mt-3 text-xs leading-relaxed text-slate-500">ร้านเครื่องใช้ไฟฟ้าออนไลน์ ส่งถึงบ้านพร้อมบริการติดตั้ง</p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="mb-3 text-xs font-bold uppercase text-slate-800">{col.title}</h3>
            <ul className="space-y-2 text-xs">
              {col.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        © 2026 VoltCraft สงวนลิขสิทธิ์ • ร้านค้าตัวอย่างสำหรับงานเรียน
      </div>
    </footer>
  );
}
