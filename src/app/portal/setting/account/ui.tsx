import type { ReactNode } from "react";

export const inputClass =
  "mt-1 w-full rounded-sm border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-brand disabled:bg-slate-100 disabled:text-slate-500";
export const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-sm bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-dark disabled:opacity-60";
export const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-sm border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-brand hover:text-brand disabled:opacity-60";

/** White card with a title row, like the "การซื้อของฉัน" page. */
export function Panel({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-sm bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-lg text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (error) return <p role="alert" className="rounded-sm bg-brand-soft px-3 py-2 text-sm text-brand-dark">{error}</p>;
  if (success) return <p role="status" className="rounded-sm bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>;
  return null;
}

export function StateNotice({ state, onRetry }: { state: "loading" | "error" | "signed-out"; onRetry?: () => void }) {
  return (
    <div className="rounded-sm bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
      {state === "loading" && "กำลังโหลด…"}
      {state === "signed-out" && (
        <>
          กรุณาเข้าสู่ระบบเพื่อดูข้อมูลบัญชี
          <div className="mt-3">
            <a href="/portal/auth" className={primaryButton}>เข้าสู่ระบบ</a>
          </div>
        </>
      )}
      {state === "error" && (
        <>
          <span className="text-brand">โหลดข้อมูลไม่สำเร็จ</span>
          {onRetry && (
            <div className="mt-3">
              <button type="button" onClick={onRetry} className={secondaryButton}>ลองอีกครั้ง</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
