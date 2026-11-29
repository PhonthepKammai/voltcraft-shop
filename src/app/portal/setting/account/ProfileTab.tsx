import { useState, type FormEvent } from "react";
import { BadgeCheck } from "lucide-react";
import type { AccountApi, AccountData } from "./useAccount";
import { FormMessage, inputClass, Panel, primaryButton } from "./ui";

const WINDOWS = [
  { id: "morning", label: "ช่วงเช้า (09:00–12:00)" },
  { id: "afternoon", label: "ช่วงบ่าย (13:00–17:00)" },
  { id: "evening", label: "ช่วงเย็น (17:00–20:00)" },
] as const;

/** "ประวัติ" — name, phone and delivery preferences saved to `users`. */
export default function ProfileTab({ account, api }: { account: AccountData; api: AccountApi }) {
  const p = account.profile;
  const [name, setName] = useState(p.name);
  const [phone, setPhone] = useState(p.phone);
  const [installWindow, setInstallWindow] = useState(p.installWindow);
  const [notifyLine, setNotifyLine] = useState(p.notifyLine);
  const [notifySms, setNotifySms] = useState(p.notifySms);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage({});
    if (name.trim().length < 2) return setMessage({ error: "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร" });
    setSaving(true);
    try {
      await api.saveProfile({ name: name.trim(), phone: phone.trim(), installWindow, notifyLine, notifySms });
      setMessage({ success: "บันทึกข้อมูลแล้ว" });
    } catch (err) {
      setMessage({ error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" });
    } finally {
      setSaving(false);
    }
  };

  const joined = new Date(p.joinedAt).toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" });

  return (
    <Panel
      title="ข้อมูลของฉัน"
      subtitle="จัดการข้อมูลส่วนตัวและการติดต่อสำหรับการจัดส่ง"
      action={<span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">เป็นสมาชิกตั้งแต่ {joined}</span>}
    >
      <form onSubmit={submit} className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <label className="text-sm text-slate-600">
          ชื่อ-นามสกุล
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={inputClass} required />
        </label>
        <label className="text-sm text-slate-600">
          เบอร์โทรศัพท์
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="เช่น 081-234-5678" className={inputClass} />
        </label>
        <div className="text-sm text-slate-600 sm:col-span-2">
          <span className="flex items-center justify-between">
            อีเมล
            {p.googleLinked && (
              <span className="flex items-center gap-1 text-xs text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" /> เชื่อมกับบัญชี Google แล้ว
              </span>
            )}
          </span>
          <input value={p.email} disabled className={inputClass} />
          <span className="mt-1 block text-xs text-slate-400">อีเมลใช้เข้าสู่ระบบ เปลี่ยนไม่ได้</span>
        </div>
        <label className="text-sm text-slate-600 sm:col-span-2">
          ช่วงเวลาที่สะดวกให้ช่างติดตั้ง
          <select value={installWindow} onChange={(e) => setInstallWindow(e.target.value as typeof installWindow)} className={inputClass}>
            {WINDOWS.map((w) => (
              <option key={w.id} value={w.id}>{w.label}</option>
            ))}
          </select>
        </label>
        <label className="flex items-start gap-3 rounded-sm border border-slate-200 p-3 text-sm">
          <input type="checkbox" checked={notifyLine} onChange={(e) => setNotifyLine(e.target.checked)} className="mt-0.5 accent-brand" />
          <span>
            <span className="block text-slate-800">แจ้งเตือนทาง LINE</span>
            <span className="text-xs text-slate-500">แจ้งก่อนช่างหรือรถส่งของถึงประมาณ 30 นาที</span>
          </span>
        </label>
        <label className="flex items-start gap-3 rounded-sm border border-slate-200 p-3 text-sm">
          <input type="checkbox" checked={notifySms} onChange={(e) => setNotifySms(e.target.checked)} className="mt-0.5 accent-brand" />
          <span>
            <span className="block text-slate-800">แจ้งเตือนทาง SMS</span>
            <span className="text-xs text-slate-500">เตือนล้างแอร์/เปลี่ยนไส้กรองทุก 6 เดือน</span>
          </span>
        </label>
        <div className="space-y-3 sm:col-span-2">
          <FormMessage {...message} />
          <button type="submit" disabled={saving} className={primaryButton}>{saving ? "กำลังบันทึก…" : "บันทึก"}</button>
        </div>
      </form>
    </Panel>
  );
}
