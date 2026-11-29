import Link from "next/link";
import { ClipboardList, ShieldCheck, UserCircle2, MapPin, KeyRound, User, Briefcase } from "lucide-react";
import type { SessionUser } from "../../storefront/hooks/useSession";
import type { ProfileTabId } from "../types";

interface AccountSidebarProps {
  user: SessionUser | null;
  activeTab: ProfileTabId;
  setActiveTab: (tab: ProfileTabId) => void;
}

const MENU: Array<{ id: ProfileTabId; label: string; icon: typeof User; group: "account" | "main" }> = [
  { id: "personal", label: "ประวัติ", icon: User, group: "account" },
  { id: "addresses", label: "ที่อยู่", icon: MapPin, group: "account" },
  { id: "security", label: "เปลี่ยนรหัสผ่าน", icon: KeyRound, group: "account" },
  { id: "orders", label: "การซื้อของฉัน", icon: ClipboardList, group: "main" },
  { id: "warranties", label: "การรับประกันสินค้า", icon: ShieldCheck, group: "main" },
];

export default function AccountSidebar({ user, activeTab, setActiveTab }: AccountSidebarProps) {
  const item = (m: (typeof MENU)[number], indent = false) => (
    <button
      key={m.id}
      type="button"
      onClick={() => setActiveTab(m.id)}
      aria-current={activeTab === m.id ? "page" : undefined}
      className={`flex w-full items-center gap-2.5 py-2 text-left text-sm ${indent ? "pl-8" : ""} ${
        activeTab === m.id ? "text-brand" : "text-slate-700 hover:text-brand"
      }`}
    >
      {!indent && <m.icon className="h-4 w-4 shrink-0 text-slate-500" />}
      {m.label}
    </button>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-48 shrink-0 md:block">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <UserCircle2 className="h-12 w-12 shrink-0 text-slate-300" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{user?.name ?? "ผู้ใช้งาน"}</p>
            <button type="button" onClick={() => setActiveTab("personal")} className="text-xs text-slate-500 hover:text-brand">
              แก้ไขข้อมูลส่วนตัว
            </button>
          </div>
        </div>
        <nav aria-label="เมนูบัญชี" className="pt-4">
          <p className="flex items-center gap-2.5 py-2 text-sm text-slate-800">
            <User className="h-4 w-4 text-slate-500" /> บัญชีของฉัน
          </p>
          {MENU.filter((m) => m.group === "account").map((m) => item(m, true))}
          {MENU.filter((m) => m.group === "main").map((m) => item(m))}
          {user?.roles.some((r) => r !== "customer") && (
            <Link href="/portal/auth" className="flex items-center gap-2.5 py-2 text-sm text-slate-700 hover:text-brand">
              <Briefcase className="h-4 w-4 text-slate-500" /> ระบบพนักงาน
            </Link>
          )}
        </nav>
      </aside>

      {/* Mobile tabs */}
      <nav aria-label="เมนูบัญชี" className="-mx-2 flex overflow-x-auto bg-white md:hidden">
        {[...MENU.filter((m) => m.group === "main"), ...MENU.filter((m) => m.group === "account")].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveTab(m.id)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm ${
              activeTab === m.id ? "border-brand text-brand" : "border-transparent text-slate-700"
            }`}
          >
            {m.label}
          </button>
        ))}
      </nav>
    </>
  );
}
