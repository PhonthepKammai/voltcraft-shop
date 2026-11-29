import { useState, type FormEvent } from "react";
import { Building2, Home, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import type { AccountApi, AccountData, Address, AddressInput } from "./useAccount";
import { FormMessage, inputClass, Panel, primaryButton, secondaryButton } from "./ui";

const LABELS: Record<Address["label"], { text: string; icon: typeof Home }> = {
  home: { text: "บ้าน", icon: Home },
  condo: { text: "คอนโด", icon: Building2 },
  office: { text: "ที่ทำงาน", icon: Building2 },
};
const MAX = 5;

function emptyAddress(account: AccountData): AddressInput {
  return {
    label: "home",
    fullName: account.profile.name,
    phone: account.profile.phone,
    addressLine: "",
    district: "",
    province: "",
    postalCode: "",
    floor: "",
    hasElevator: false,
    note: "",
    isDefault: account.addresses.length === 0,
  };
}

/** "ที่อยู่" — addresses embedded in the user's document (`users.addresses`). */
export default function AddressesTab({ account, api }: { account: AccountData; api: AccountApi }) {
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ระบบขัดข้อง");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="ที่อยู่ของฉัน"
      subtitle="ใช้เป็นที่อยู่จัดส่งตอนสั่งซื้อ ที่อยู่เริ่มต้นจะถูกกรอกให้อัตโนมัติ"
      action={
        <button type="button" onClick={() => setEditing("new")} disabled={account.addresses.length >= MAX} className={primaryButton}>
          <Plus className="h-4 w-4" /> เพิ่มที่อยู่ใหม่
        </button>
      }
    >
      <FormMessage error={error} />
      {account.addresses.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          <MapPin className="mx-auto mb-2 h-10 w-10 text-slate-300" />
          ยังไม่มีที่อยู่ที่บันทึกไว้
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {account.addresses.map((a) => {
            const Label = LABELS[a.label];
            return (
              <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-900">{a.fullName}</span>
                    <span className="text-slate-300">|</span>
                    <span className="text-slate-500">{a.phone}</span>
                  </p>
                  <p className="mt-1 text-slate-600">{a.addressLine}</p>
                  <p className="text-slate-600">{a.district}, {a.province} {a.postalCode}</p>
                  {(a.floor || a.note) && (
                    <p className="mt-1 text-xs text-slate-500">
                      {a.floor && <>ชั้น {a.floor} • {a.hasElevator ? "มีลิฟต์ขนของ" : "ไม่มีลิฟต์ (ยกขึ้นบันได)"}</>}
                      {a.floor && a.note && " • "}
                      {a.note}
                    </p>
                  )}
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {a.isDefault && <span className="rounded-sm border border-brand px-1.5 py-0.5 text-xs text-brand">ค่าเริ่มต้น</span>}
                    <span className="inline-flex items-center gap-1 rounded-sm border border-slate-300 px-1.5 py-0.5 text-xs text-slate-600">
                      <Label.icon className="h-3 w-3" /> {Label.text}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditing(a)} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                      <Pencil className="h-3.5 w-3.5" /> แก้ไข
                    </button>
                    {!a.isDefault && (
                      <button type="button" onClick={() => setDeleting(a)} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                        <Trash2 className="h-3.5 w-3.5" /> ลบ
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={a.isDefault || busy}
                    onClick={() => void run(() => api.updateAddress(a.id, { isDefault: true }))}
                    className={`${secondaryButton} text-xs disabled:border-slate-200 disabled:text-slate-400`}
                  >
                    ตั้งเป็นค่าเริ่มต้น
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {account.addresses.length >= MAX && <p className="mt-2 text-xs text-slate-500">บันทึกได้สูงสุด {MAX} ที่อยู่</p>}

      {editing && (
        <AddressForm
          initial={editing === "new" ? emptyAddress(account) : editing}
          title={editing === "new" ? "เพิ่มที่อยู่ใหม่" : "แก้ไขที่อยู่"}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            if (editing === "new") await api.addAddress(values);
            else await api.updateAddress(editing.id, values);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-t-lg bg-white p-5 sm:rounded-sm">
            <h3 className="text-lg text-slate-900">ลบที่อยู่นี้?</h3>
            <p className="mt-2 text-sm text-slate-600">{deleting.addressLine}, {deleting.district}</p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setDeleting(null)} className={`${secondaryButton} flex-1`}>ยกเลิก</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void run(async () => { await api.deleteAddress(deleting.id); setDeleting(null); })}
                className={`${primaryButton} flex-1`}
              >
                ลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

function AddressForm({
  initial,
  title,
  onClose,
  onSave,
}: {
  initial: AddressInput;
  title: string;
  onClose: () => void;
  onSave: (values: AddressInput) => Promise<void>;
}) {
  const [v, setV] = useState<AddressInput>({ ...initial });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof AddressInput>(k: K, value: AddressInput[K]) => setV((prev) => ({ ...prev, [k]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (v.fullName.trim().length < 2) return setError("กรุณากรอกชื่อผู้รับ");
    if (!/^[0-9+\-\s()]{9,20}$/.test(v.phone.trim())) return setError("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง");
    if (v.addressLine.trim().length < 5) return setError("กรุณากรอกที่อยู่ให้ครบ");
    if (!v.district.trim() || !v.province.trim()) return setError("กรุณากรอกเขต/อำเภอ และจังหวัด");
    if (!/^\d{5}$/.test(v.postalCode)) return setError("รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก");
    setSaving(true);
    try {
      await onSave(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <form onSubmit={submit} className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-lg bg-white sm:rounded-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-lg text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 text-slate-500 hover:text-slate-900"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid flex-1 gap-3 overflow-y-auto px-5 py-4 sm:grid-cols-2">
          <label className="text-sm text-slate-600">ชื่อผู้รับ<input value={v.fullName} onChange={(e) => set("fullName", e.target.value)} className={inputClass} /></label>
          <label className="text-sm text-slate-600">เบอร์โทรศัพท์<input value={v.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" className={inputClass} /></label>
          <label className="text-sm text-slate-600 sm:col-span-2">บ้านเลขที่ ซอย ถนน<input value={v.addressLine} onChange={(e) => set("addressLine", e.target.value)} className={inputClass} /></label>
          <label className="text-sm text-slate-600">เขต/อำเภอ<input value={v.district} onChange={(e) => set("district", e.target.value)} className={inputClass} /></label>
          <label className="text-sm text-slate-600">จังหวัด<input value={v.province} onChange={(e) => set("province", e.target.value)} className={inputClass} /></label>
          <label className="text-sm text-slate-600">รหัสไปรษณีย์<input value={v.postalCode} onChange={(e) => set("postalCode", e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" className={inputClass} /></label>
          <label className="text-sm text-slate-600">ชั้นที่ติดตั้ง (ไม่บังคับ)<input value={v.floor} onChange={(e) => set("floor", e.target.value)} placeholder="เช่น 1 หรือ 18" className={inputClass} /></label>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={v.hasElevator} onChange={(e) => set("hasElevator", e.target.checked)} className="accent-brand" />
            มีลิฟต์ขนของ (สำหรับตู้เย็น/เครื่องซักผ้าขนาดใหญ่)
          </label>
          <label className="text-sm text-slate-600 sm:col-span-2">หมายเหตุถึงคนส่ง (ไม่บังคับ)<input value={v.note} onChange={(e) => set("note", e.target.value)} maxLength={300} placeholder="เช่น ฝากไว้ที่นิติบุคคล" className={inputClass} /></label>
          <fieldset className="text-sm text-slate-600 sm:col-span-2">
            <legend>ประเภทที่อยู่</legend>
            <div className="mt-1 flex gap-2">
              {(Object.keys(LABELS) as Address["label"][]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => set("label", k)}
                  aria-pressed={v.label === k}
                  className={`rounded-sm border px-3 py-1.5 text-sm ${v.label === k ? "border-brand text-brand" : "border-slate-300 text-slate-600"}`}
                >
                  {LABELS[k].text}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={v.isDefault} onChange={(e) => set("isDefault", e.target.checked)} className="accent-brand" />
            ตั้งเป็นที่อยู่เริ่มต้น
          </label>
        </div>
        <div className="space-y-2 border-t border-slate-100 px-5 py-3">
          <FormMessage error={error} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={secondaryButton}>ยกเลิก</button>
            <button type="submit" disabled={saving} className={primaryButton}>{saving ? "กำลังบันทึก…" : "บันทึก"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
