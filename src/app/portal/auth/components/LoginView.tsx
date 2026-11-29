import { INPUT_CLASS } from "../constants";
import type { AuthApi } from "../hooks/useAuth";
import type { ShowToast } from "../types";
import GoogleButton from "./GoogleButton";
import PasswordToggle from "./ui/PasswordToggle";

interface LoginViewProps {
  auth: AuthApi;
  showToast: ShowToast;
}

export default function LoginView({ auth, showToast }: LoginViewProps) {
  const {
    isLoading,
    googleEnabled,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    showLoginPassword,
    setShowLoginPassword,
    handleLogin,
    switchView,
  } = auth;

  return (
    <section className="rounded-md bg-white p-7 shadow-xl">
      <h2 className="mb-6 text-xl text-slate-900">เข้าสู่ระบบ</h2>

      <form onSubmit={handleLogin} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="sr-only">อีเมล</label>
          <input
            id="login-email"
            type="email"
            value={loginEmail}
            onChange={(event) => setLoginEmail(event.target.value)}
            placeholder="อีเมล"
            autoComplete="email"
            className={INPUT_CLASS}
            required
          />
        </div>

        <div className="relative">
          <label htmlFor="login-password" className="sr-only">รหัสผ่าน</label>
          <input
            id="login-password"
            type={showLoginPassword ? "text" : "password"}
            value={loginPassword}
            onChange={(event) => setLoginPassword(event.target.value)}
            placeholder="รหัสผ่าน"
            autoComplete="current-password"
            className={`${INPUT_CLASS} pr-11`}
            required
          />
          <PasswordToggle visible={showLoginPassword} onToggle={() => setShowLoginPassword(!showLoginPassword)} />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium uppercase text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              กำลังเข้าสู่ระบบ...
            </>
          ) : (
            "เข้าสู่ระบบ"
          )}
        </button>

        <div className="flex justify-between text-xs">
          <button
            type="button"
            onClick={() => showToast("กรุณาติดต่อฝ่ายบริการลูกค้าเพื่อรีเซ็ตรหัสผ่าน", "info")}
            className="text-sky-700 hover:underline"
          >
            ลืมรหัสผ่าน
          </button>
        </div>
      </form>

      {googleEnabled && <GoogleButton label="เข้าสู่ระบบด้วย Google" />}

      <p className="mt-8 text-center text-sm text-slate-400">
        เพิ่งเคยเข้ามาใน VoltCraft ใช่หรือไม่?{" "}
        <button type="button" onClick={() => switchView("register")} className="font-medium text-brand hover:underline">
          สมัครใหม่
        </button>
      </p>
    </section>
  );
}
