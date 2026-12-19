import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  ApiError,
  api,
  endSession,
  loadStoredAccessToken,
  setSessionExpiredHandler,
  startSession,
} from "@/lib/api";
import type { Session } from "@/lib/api";
import { readTokens } from "@/lib/token-storage";

export interface AuthUser {
  id: string;
  role: string;
  status: string;
  mustChangePassword: boolean;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
}

type AuthStatus = "loading" | "signedOut" | "signedIn";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (identifier: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (input: { firstName: string; lastName: string; phone: string | null }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  replaceUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const WRONG_APP_MESSAGE = "This app is for students. Teachers and admins, please use your own app.";

async function revokeToken(refreshToken: string) {
  try {
    await api("/auth/logout", { method: "POST", body: { refreshToken }, auth: false });
  } catch {
    // Signing out locally still works if the server cannot be reached.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus("signedOut");
    });

    async function restore() {
      const hasTokens = await loadStoredAccessToken();
      if (!hasTokens) {
        setStatus("signedOut");
        return;
      }
      try {
        const me = await api<AuthUser | { user: AuthUser }>("/auth/me");
        const current = "user" in me ? me.user : me;
        if (current.role !== "STUDENT") throw new ApiError("WRONG_APP", WRONG_APP_MESSAGE, 403);
        setUser(current);
        setStatus("signedIn");
      } catch (error) {
        const offline = error instanceof ApiError && error.code === "NETWORK_ERROR";
        if (!offline) await endSession();
        setStatus("signedOut");
      }
    }

    void restore();
    return () => setSessionExpiredHandler(null);
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    const session = await api<Session<AuthUser>>("/auth/login", {
      method: "POST",
      body: { identifier, password },
      auth: false,
    });
    if (session.user.role !== "STUDENT") {
      await revokeToken(session.refreshToken);
      throw new ApiError("WRONG_APP", WRONG_APP_MESSAGE, 403);
    }
    await startSession(session);
    setUser(session.user);
    setStatus("signedIn");
  }, []);

  const signOut = useCallback(async () => {
    const tokens = await readTokens();
    if (tokens) await revokeToken(tokens.refreshToken);
    await endSession();
    setUser(null);
    setStatus("signedOut");
  }, []);

  const updateProfile = useCallback(async (input: { firstName: string; lastName: string; phone: string | null }) => {
    const result = await api<{ user: AuthUser }>("/auth/me", { method: "PATCH", body: input });
    setUser(result.user);
  }, []);

  // Changing the password issues new tokens; the old ones stop working, so the new ones are saved.
  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const session = await api<Session<AuthUser>>("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
    await startSession(session);
    setUser(session.user);
  }, []);

  const replaceUser = useCallback((next: AuthUser) => setUser(next), []);

  const value = useMemo(
    () => ({ status, user, signIn, signOut, updateProfile, changePassword, replaceUser }),
    [status, user, signIn, signOut, updateProfile, changePassword, replaceUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
