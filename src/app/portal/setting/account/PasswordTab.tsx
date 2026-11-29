import { useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import type { AccountApi, AccountData } from "./useAccount";
import { FormMessage, inputClass, Panel, primaryButton } from "./ui";

/** "เปลี่ยนรหัสผ่าน" — checks the current password on the server (bcrypt). */
export default function PasswordTab({ account, api }: { account: AccountData; api: AccountApi }) {
  const hasPassword = account.profile.hasPassword;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage({});
    if (hasPassword && !current) return setMessage({ error: "กรุณากรอกรหัสผ่านปัจจุบัน" });
    if (next.length < 8) return setMessage({ error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร" });
    if (next !== confirm) return setMessage({ error: "ยืนยันรหัสผ่านใหม่ไม่ตรงกัน" });
    setSaving(true);
    try {
      const text = await api.changePassword(current, next);
      setMessage({ success: text });
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setMessage({ error: err instanceof Error ? err.message : "เปลี่ยนรหัสผ่านไม่สำเร็จ" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title={hasPassword ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}
      subtitle={hasPassword ? "เพื่อความปลอดภัย กรุณาอย่าแชร์รหัสผ่านกับผู้อื่น" : "บัญชีนี้สมัครด้วย Google ตั้งรหัสผ่านเพื่อเข้าสู่ระบบด้วยอีเมลได้ด้วย"}
    >
      <form onSubmit={submit} className="grid max-w-xl gap-4">
        {hasPassword && (
          <label className="text-sm text-slate-600">
            รหัสผ่านปัจจุบัน
            <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-slate-600">
            รหัสผ่านใหม่
            <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="อย่างน้อย 8 ตัวอักษร" className={inputClass} />
          </label>
          <label className="text-sm text-slate-600">
            ยืนยันรหัสผ่านใหม่
            <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
          </label>
        </div>
        <p className="flex items-start gap-2 rounded-sm bg-slate-50 p-3 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          รหัสผ่านถูกเข้ารหัสด้วย bcrypt ก่อนบันทึกลงฐานข้อมูล ไม่มีใครเห็นรหัสผ่านจริงของคุณ
        </p>
        <FormMessage {...message} />
        <div>
          <button type="submit" disabled={saving} className={primaryButton}>{saving ? "กำลังบันทึก…" : hasPassword ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}</button>
        </div>
      </form>
    </Panel>
  );
}
