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
import type { DemoUser, PublicUser } from "@/features/auth/data/demo-users";
import {
  SESSION_STORAGE_KEY,
  appendRegisteredUser,
  getAllUsers,
  toPublicUser,
} from "@/features/auth/lib/user-store";

export interface AuthResult {
  ok: boolean;
  error?: string;
  user?: PublicUser;
}

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => AuthResult;
  register: (name: string, email: string, password: string) => AuthResult;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): PublicUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<PublicUser>;
    if (!stored.id) return null;

    const fresh = getAllUsers().find((u) => u.id === stored.id);
    if (!fresh || fresh.status === "suspended") {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return toPublicUser(fresh);
  } catch {
    return null;
  }
}

/**
 * Provides client-side demo authentication state backed by localStorage.
 * Designed behind a minimal interface so it can be swapped for server-side
 * session/JWT auth without changing consumer components.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const session = readStoredSession();
    queueMicrotask(() => {
      setUser(session);
      setIsLoading(false);
    });
  }, []);

  const persistSession = useCallback((nextUser: PublicUser | null) => {
    setUser(nextUser);
    if (typeof window === "undefined") return;
    if (nextUser) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, []);

  const login = useCallback(
    (email: string, password: string): AuthResult => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        return { ok: false, error: "Please enter both email and password." };
      }

      const allUsers = getAllUsers();
      const matched = allUsers.find(
        (candidate) =>
          candidate.email.toLowerCase() === normalizedEmail &&
          candidate.password === password
      );

      if (!matched) {
        return {
          ok: false,
          error: "Invalid email or password. Try the demo account below.",
        };
      }

      if (matched.status === "suspended") {
        return {
          ok: false,
          error: "This account has been suspended. Contact an administrator.",
        };
      }

      const publicUser = toPublicUser(matched);
      persistSession(publicUser);
      return { ok: true, user: publicUser };
    },
    [persistSession]
  );

  const register = useCallback(
    (name: string, email: string, password: string): AuthResult => {
      const trimmedName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (!trimmedName) {
        return { ok: false, error: "Please enter your full name." };
      }
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (password.length < 6) {
        return {
          ok: false,
          error: "Password must be at least 6 characters long.",
        };
      }

      const allUsers = getAllUsers();
      const exists = allUsers.some(
        (candidate) => candidate.email.toLowerCase() === normalizedEmail
      );

      if (exists) {
        return {
          ok: false,
          error: "An account with this email already exists.",
        };
      }

      const newUser: DemoUser = {
        id: `user-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        password,
        role: "Candidate",
        accountRole: "user",
        status: "active",
        createdAt: new Date().toISOString(),
      };

      appendRegisteredUser(newUser);

      const publicUser = toPublicUser(newUser);
      persistSession(publicUser);
      return { ok: true, user: publicUser };
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    persistSession(null);
  }, [persistSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
