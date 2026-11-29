import { useCallback, useEffect, useState } from "react";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

/** Reads the signed-in user from /api/auth/me for the shop header. */
export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => (response.ok ? ((await response.json()) as { user: SessionUser }) : null))
      .then((data) => active && setUser(data?.user ?? null))
      .catch(() => undefined)
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  return { user, isLoading, signOut };
}
