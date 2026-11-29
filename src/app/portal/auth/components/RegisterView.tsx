import { INPUT_CLASS } from "../constants";
import type { AuthApi } from "../hooks/useAuth";
import { getPasswordStrength } from "../utils";
import GoogleButton from "./GoogleButton";
import PasswordToggle from "./ui/PasswordToggle";

interface RegisterViewProps {
  auth: AuthApi;
}

const STRENGTH_LABELS = ["", "อ่อนมาก", "อ่อน", "พอใช้", "ดี", "แข็งแรง"];
const STRENGTH_COLORS = ["bg-slate-200", "bg-red-500", "bg-orange-500", "bg-amber-400", "bg-lime-500", "bg-emerald-500"];

export default function RegisterView({ auth }: RegisterViewProps) {
  const {
    isLoading,
    googleEnabled,
    fullName,
    setFullName,
    registerEmail,
    setRegisterEmail,
    registerPassword,
    setRegisterPassword,
    confirmPassword,
    setConfirmPassword,
    showRegisterPassword,
    setShowRegisterPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    isCorporateStaff,
    setIsCorporateStaff,
    handleRegister,
    switchView,
  } = auth;

  const strength = getPasswordStrength(registerPassword);
  const mismatch = confirmPassword.length > 0 && confirmPassword !== registerPassword;

  return (
    <section className="rounded-md bg-white p-7 shadow-xl">
      <h2 className="mb-6 text-xl text-slate-900">สมัครใหม่</h2>

      <form onSubmit={handleRegister} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="sr-only">ชื่อ-นามสกุล</label>
          <input id="reg-name" value={fullName} onChange={(e) => setFullName(e.target.value)}
            placeholder="ชื่อ-นามสกุล" autoComplete="name" maxLength={100} className={INPUT_CLASS} required />
        </div>

        <div>
          <label htmlFor="reg-email" className="sr-only">อีเมล</label>
          <input id="reg-email" type="email" value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)}
            placeholder="อีเมล" autoComplete="email" className={INPUT_CLASS} required />
        </div>

        <div>
          <div className="relative">
            <label htmlFor="reg-password" className="sr-only">รหัสผ่าน</label>
            <input id="reg-password" type={showRegisterPassword ? "text" : "password"} value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)} placeholder="รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)"
              autoComplete="new-password" className={`${INPUT_CLASS} pr-11`} required />
            <PasswordToggle visible={showRegisterPassword} onToggle={() => setShowRegisterPassword(!showRegisterPassword)} />
          </div>
          {registerPassword && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className={`h-1 flex-1 rounded ${i <= strength ? STRENGTH_COLORS[strength] : "bg-slate-200"}`} />
                ))}
              </div>
              <span className="w-16 text-right text-xs text-slate-500">{STRENGTH_LABELS[strength]}</span>
            </div>
          )}
        </div>

        <div>
          <div className="relative">
            <label htmlFor="reg-confirm" className="sr-only">ยืนยันรหัสผ่าน</label>
            <input id="reg-confirm" type={showConfirmPassword ? "text" : "password"} value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} placeholder="ยืนยันรหัสผ่าน"
              autoComplete="new-password"
              className={`${INPUT_CLASS} pr-11 ${mismatch ? "border-red-400" : ""}`} required />
            <PasswordToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} />
          </div>
          {mismatch && <p className="mt-1 text-xs text-red-500">รหัสผ่านไม่ตรงกัน</p>}
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-500">
          <input type="checkbox" checked={isCorporateStaff} onChange={(e) => setIsCorporateStaff(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand" />
          ฉันเป็นพนักงาน VoltCraft (ผู้ดูแลระบบจะกำหนดสิทธิ์ให้ภายหลัง)
        </label>

        <button
          type="submit"
          disabled={isLoading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium uppercase text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              กำลังสมัคร...
            </>
          ) : (
            "สมัครใหม่"
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-slate-500">
          การสมัครสมาชิกถือว่าคุณยอมรับ <span className="text-brand">เงื่อนไขการให้บริการ</span> และ{" "}
          <span className="text-brand">นโยบายความเป็นส่วนตัว</span> ของ VoltCraft
        </p>
      </form>

      {googleEnabled && <GoogleButton label="สมัครด้วย Google" />}

      <p className="mt-6 text-center text-sm text-slate-400">
        มีบัญชีแล้วใช่หรือไม่?{" "}
        <button type="button" onClick={() => switchView("login")} className="font-medium text-brand hover:underline">
          เข้าสู่ระบบ
        </button>
      </p>
    </section>
  );
}
