"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, type User } from "@/lib/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionError: string | null;
  refreshSession: () => Promise<User | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const response = await api.auth.me();
      setUser(response.data);
      setSessionError(null);
      return response.data;
    } catch (error) {
      setUser(null);
      if (error instanceof ApiError && error.status === 401) {
        setSessionError(null);
        return null;
      }
      setSessionError(
        error instanceof Error ? error.message : "Could not verify your session.",
      );
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
    setLoading(false);
    setSessionError(null);
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    let active = true;

    api.auth
      .me()
      .then((response) => {
        if (active) setUser(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setUser(null);
          setSessionError(
            error instanceof ApiError && error.status === 401
              ? null
              : error instanceof Error
                ? error.message
                : "Could not verify your session.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onExpired = () => {
      setUser(null);
      setLoading(false);
      setSessionError(null);
      router.replace("/login");
    };
    window.addEventListener("expense-session-expired", onExpired);

    return () => {
      active = false;
      window.removeEventListener("expense-session-expired", onExpired);
    };
  }, [router]);

  const value = useMemo(
    () => ({ user, loading, sessionError, refreshSession, signOut }),
    [user, loading, sessionError, refreshSession, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
