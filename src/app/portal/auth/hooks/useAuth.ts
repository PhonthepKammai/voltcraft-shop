import { useEffect, useState, type FormEvent } from "react";
import { ROLE_CONFIG } from "../roleConfig";
import type { AuthView, Role, ShowToast, UserAccount } from "../types";
import { isValidEmail } from "../utils";

type AuthResponse = { user: UserAccount };

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.message === "string" ? data.message : "เกิดข้อผิดพลาด กรุณาลองใหม่");
  }
  return data as T;
}

/** Returns ?next= only when it is a same-site path (blocks open redirects). */
function getSafeNextPath(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next.startsWith("/api/") || next.startsWith("/portal/auth")) return null;
  return next;
}

/** Where a user lands after signing in: ?next=, the shop for customers, or the role picker. */
function landingPath(user: UserAccount): string | null {
  const next = getSafeNextPath();
  if (next) return next;
  if (user.roles.length === 1) return ROLE_CONFIG[user.roles[0]].destination;
  return null;
}

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "ยังไม่ได้ตั้งค่าการเข้าสู่ระบบด้วย Google",
  google_cancelled: "ยกเลิกการเข้าสู่ระบบด้วย Google แล้ว",
  google_state: "การเข้าสู่ระบบด้วย Google หมดเวลาหรือไม่ถูกต้อง กรุณาลองใหม่",
  google_failed: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่",
  account_disabled: "บัญชีนี้ถูกระงับชั่วคราว กรุณาติดต่อผู้ดูแลระบบ",
  server_error: "ระบบขัดข้อง กรุณาตรวจการเชื่อมต่อฐานข้อมูลแล้วลองใหม่",
};

function initialView(): AuthView {
  if (typeof window === "undefined") return "login";
  return new URLSearchParams(window.location.search).get("mode") === "register" ? "register" : "login";
}

export function useAuth(showToast: ShowToast, dismissToast: () => void) {
  const [view, setView] = useState<AuthView>("login");
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isCorporateStaff, setIsCorporateStaff] = useState(false);

  useEffect(() => {
    let active = true;
    // /portal/auth?mode=register opens the sign-up form directly.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
    setView(initialView());
    // Errors sent back from the Google sign-in callback (?error=...).
    const params = new URLSearchParams(window.location.search);
    const errorCode = params.get("error");
    if (errorCode) {
      showToast(ERROR_MESSAGES[errorCode] ?? "เข้าสู่ระบบไม่สำเร็จ", "error");
      params.delete("error");
      const query = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }
    fetch("/api/auth/providers", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as { google?: boolean }) : null))
      .then((p) => active && setGoogleEnabled(Boolean(p?.google)))
      .catch(() => undefined);
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as AuthResponse;
      })
      .then((data) => {
        if (!active || !data?.user) return;
        const next = getSafeNextPath();
        if (next) {
          window.location.assign(next);
          return;
        }
        // Already signed in: show the account card (go to shop / switch role / sign out).
        setCurrentUser(data.user);
        setView("gateway");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const enterRole = (role: Role, user: UserAccount) => {
    if (!user.roles.includes(role)) {
      showToast("บัญชีนี้ไม่มีสิทธิ์เข้าใช้งานส่วนนี้", "error");
      return;
    }
    setSelectedRole(role);
    window.location.assign(ROLE_CONFIG[role].destination);
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      showToast("กรุณากรอกอีเมลและรหัสผ่าน", "error");
      return;
    }
    if (!isValidEmail(loginEmail)) {
      showToast("รูปแบบอีเมลไม่ถูกต้อง", "error");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const { user } = await readResponse<AuthResponse>(response);
      const target = landingPath(user);
      if (target) {
        showToast("เข้าสู่ระบบสำเร็จ กำลังพาไปหน้าถัดไป...", "success");
        window.location.assign(target);
        return;
      }
      setCurrentUser(user);
      setSelectedRole(null);
      setView("gateway");
      showToast("เข้าสู่ระบบสำเร็จ กรุณาเลือกส่วนที่ต้องการใช้งาน", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "เข้าสู่ระบบไม่สำเร็จ", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (fullName.trim().length < 2) {
      showToast("กรุณากรอกชื่อ-นามสกุล (อย่างน้อย 2 ตัวอักษร)", "error");
      return;
    }
    if (!isValidEmail(registerEmail)) {
      showToast("รูปแบบอีเมลไม่ถูกต้อง", "error");
      return;
    }
    if (registerPassword.length < 8) {
      showToast("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร", "error");
      return;
    }
    if (registerPassword !== confirmPassword) {
      showToast("รหัสผ่านทั้งสองช่องไม่ตรงกัน", "error");
      return;
    }

    setIsLoading(true);
    try {
      await readResponse<{ message: string }>(await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fullName.trim(), email: registerEmail.trim(), password: registerPassword, corporateRegistration: isCorporateStaff }),
      }));

      setLoginEmail(registerEmail.trim().toLowerCase());
      setLoginPassword("");
      setFullName("");
      setRegisterEmail("");
      setRegisterPassword("");
      setConfirmPassword("");
      setIsCorporateStaff(false);
      setView("login");
      showToast("สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "สมัครสมาชิกไม่สำเร็จ", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Always clear the local view; a later request can clear an expired cookie.
    } finally {
      setCurrentUser(null);
      setSelectedRole(null);
      setLoginEmail("");
      setLoginPassword("");
      setView("login");
      showToast("ออกจากระบบเรียบร้อยแล้ว", "success");
    }
  };

  const handleSwitchRole = () => {
    if (!currentUser) return;
    setSelectedRole(null);
    setView("gateway");
  };

  const switchView = (nextView: "login" | "register") => {
    setView(nextView);
    dismissToast();
  };

  return {
    view,
    setView,
    currentUser,
    selectedRole,
    isLoading,
    googleEnabled,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    showLoginPassword,
    setShowLoginPassword,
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
    handleLogin,
    handleRegister,
    enterRole,
    handleSwitchRole,
    handleSignOut,
    switchView,
  };
}

export type AuthApi = ReturnType<typeof useAuth>;
