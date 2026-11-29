import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AdminProductsClient from "./AdminProductsClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "จัดการสินค้า | VoltCraft Admin" };

/**
 * Admin product manager. The role check runs here on the server (and again in
 * every /api/admin/* route), so hiding a link is not the only protection.
 */
export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/portal/auth");

  if (!user.roles.includes("admin")) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] p-4">
        <div className="max-w-sm rounded-sm bg-white p-6 text-center shadow-sm">
          <p className="text-4xl font-bold text-brand">403</p>
          <h1 className="mt-2 text-lg font-medium text-slate-900">หน้านี้สำหรับผู้ดูแลระบบเท่านั้น</h1>
          <p className="mt-1 text-sm text-slate-500">บัญชี {user.email} ไม่มีสิทธิ์ admin</p>
          <Link href="/" className="mt-4 inline-flex rounded-sm bg-brand px-4 py-2 text-sm text-white hover:bg-brand-dark">
            กลับหน้าร้าน
          </Link>
        </div>
      </main>
    );
  }

  return <AdminProductsClient userName={user.name} />;
}
