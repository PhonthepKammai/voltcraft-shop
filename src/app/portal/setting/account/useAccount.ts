import { useCallback, useEffect, useState } from "react";
import type { AccountView } from "@/lib/account";
import type { WarrantyView } from "@/lib/warranties";

export type AccountData = AccountView;
export type Address = AccountView["addresses"][number];
export type AddressInput = Omit<Address, "id">;
export type Warranty = WarrantyView;

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(data.message || "ระบบขัดข้อง กรุณาลองใหม่");
  return data;
}

/** Profile, addresses and password for "บัญชีของฉัน" — all from /api/account (MongoDB `users`). */
export function useAccount() {
  const [account, setAccount] = useState<AccountData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signed-out" | "error">("loading");

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (res.status === 401) return setState("signed-out");
      if (!res.ok) throw new Error();
      setAccount((await res.json()) as AccountData);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
  }, [reload]);

  const saveProfile = async (profile: Pick<AccountData["profile"], "name" | "phone" | "installWindow" | "notifyLine" | "notifySms">) =>
    setAccount(await send<AccountData>("/api/account", "PATCH", profile));
  const addAddress = async (address: AddressInput) => setAccount(await send<AccountData>("/api/account/addresses", "POST", address));
  const updateAddress = async (id: string, address: Partial<AddressInput>) =>
    setAccount(await send<AccountData>(`/api/account/addresses/${id}`, "PATCH", address));
  const deleteAddress = async (id: string) => setAccount(await send<AccountData>(`/api/account/addresses/${id}`, "DELETE"));
  const changePassword = async (currentPassword: string, newPassword: string) => {
    const data = await send<{ message: string }>("/api/account/password", "POST", { currentPassword, newPassword });
    await reload();
    return data.message;
  };

  return { account, state, reload, saveProfile, addAddress, updateAddress, deleteAddress, changePassword };
}

export type AccountApi = ReturnType<typeof useAccount>;

/** Warranties from the user's own orders (/api/account/warranties). */
export function useWarrantyList() {
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/account/warranties", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setWarranties(((await res.json()) as { warranties: Warranty[] }).warranties);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void reload();
  }, [reload]);
  return { warranties, state, reload };
}
