import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, refreshSession, setAccessToken, setSessionLostHandler } from "@/lib/api";
import type { AuthUser, SessionPayload } from "@/lib/api";
import { AuthContext, NotAdminError } from "./auth-context";
import type { AuthContextValue, AuthStatus } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setStatus("unauthenticated");
    queryClient.clear();
  }, [queryClient]);

  // If the API reports the session is gone, return to the sign-in screen.
  useEffect(() => {
    setSessionLostHandler(clearSession);
    return () => setSessionLostHandler(null);
  }, [clearSession]);

  // On first load, ask the API for a fresh session using the refresh cookie.
  useEffect(() => {
    let active = true;

    refreshSession()
      .then(async (session) => {
        if (!active) return;
        if (session.user.role !== "ADMIN") {
          await api.post("/auth/logout").catch(() => undefined);
          setAccessToken(null);
          setStatus("unauthenticated");
          return;
        }
        setUser(session.user);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!active) return;
        setAccessToken(null);
        setStatus("unauthenticated");
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    const session = await api.post<SessionPayload>("/auth/login", {
      identifier,
      password,
      deviceName: "Admin dashboard",
    });

    if (session.user.role !== "ADMIN") {
      await api.post("/auth/logout").catch(() => undefined);
      throw new NotAdminError();
    }

    setAccessToken(session.accessToken);
    setUser(session.user);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // The local session is cleared regardless of whether the server call succeeded.
    }
    clearSession();
  }, [clearSession]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const session = await api.post<SessionPayload>("/auth/change-password", {
      currentPassword,
      newPassword,
    });
    // The server ended every other session and issued a fresh one for this device.
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signIn, signOut, changePassword }),
    [status, user, signIn, signOut, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
