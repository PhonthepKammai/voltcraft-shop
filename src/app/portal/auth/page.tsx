"use client";

import AuthShell from "./components/AuthShell";
import GatewayView from "./components/GatewayView";
import LoginView from "./components/LoginView";
import RegisterView from "./components/RegisterView";
import Toast from "./components/ui/Toast";
import { useAuth } from "./hooks/useAuth";
import { useToast } from "./hooks/useToast";

export default function VoltCraftAuthPage() {
  const { toast, showToast, dismissToast } = useToast();
  const auth = useAuth(showToast, dismissToast);
  const { view, currentUser, enterRole, handleSignOut } = auth;

  const title = view === "register" ? "สมัครใหม่" : view === "login" ? "เข้าสู่ระบบ" : "บัญชีของฉัน";

  return (
    <>
      <Toast toast={toast} onDismiss={dismissToast} />
      <AuthShell title={title}>
        {view === "login" && <LoginView auth={auth} showToast={showToast} />}
        {view === "register" && <RegisterView auth={auth} />}
        {(view === "gateway" || view === "portal") && (
          <GatewayView currentUser={currentUser} enterRole={enterRole} handleSignOut={handleSignOut} />
        )}
      </AuthShell>
    </>
  );
}
