import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
const AuthCtx = createContext(null);
export const useAuth = () => { const c = useContext(AuthCtx); if (!c)
  throw new Error("useAuth outside provider"); return c; };
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      setUser((await api("/auth/me")).user);
    }
    catch (e) {
      if (!(e instanceof ApiError && e.status === 401))
        console.error(e);
      setUser(null);
    }
    finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const login = useCallback(async (email, password) => { await api("/auth/login", { method: "POST", body: { email, password } }); await refresh(); }, [refresh]);
  const logout = useCallback(async () => { try {
    await api("/auth/logout", { method: "POST" });
  }
  finally {
    setUser(null);
  } }, []);
  const can = useCallback((p) => !!user?.permissions.includes(p), [user]);
  return <AuthCtx.Provider value={{ user, loading, login, logout, can, refresh }}>{children}</AuthCtx.Provider>;
}
