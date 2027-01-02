"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Footer } from "@/components/Footer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/features/auth/context/AuthContext";
import { DEMO_USERS } from "@/features/auth/data/demo-users";

interface AuthFormProps {
  mode: "login" | "register";
}

function getSafeRedirect(target: string | null): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/";
  }
  return target;
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register } = useAuth();

  const isLogin = mode === "login";
  const reason = searchParams.get("reason");
  const rawRedirect = searchParams.get("redirect");
  const redirectTo = getSafeRedirect(rawRedirect);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const demoUser = DEMO_USERS[0];
  const demoAdmin = DEMO_USERS.find((u) => u.accountRole === "admin");

  const handleFillDemo = (target = demoUser) => {
    if (!target) return;
    setEmail(target.email);
    setPassword(target.password);
    setError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (isLogin) {
      const result = login(email, password);
      if (!result.ok) {
        setError(result.error ?? "Login failed.");
        return;
      }
      const destination =
        rawRedirect ? redirectTo : result.user?.accountRole === "admin" ? "/admin" : "/";
      router.push(destination);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const result = register(name, email, password);
    if (!result.ok) {
      setError(result.error ?? "Registration failed.");
      return;
    }
    router.push(redirectTo);
  };

  return (
    <div className="flex min-h-dvh md:h-dvh md:overflow-hidden flex-col justify-between bg-background text-foreground">
      <div className="px-5 pt-5 sm:px-10 sm:pt-6">
        <header className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <BrandLogo />
          <ThemeToggle />
        </header>
      </div>

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-4 sm:px-10">
        <div className="rounded-lg border border-border bg-card p-6 shadow-xs sm:p-7">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground">
            {isLogin ? "Sign in" : "Create account"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLogin
              ? "Enter your credentials to continue."
              : "Register an account to get started."}
          </p>

          {reason === "auth-required" && (
            <p className="mt-4 rounded-md border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              Please sign in to access Mock Interview with AI and Job
              Application Tracker.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {!isLogin && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-foreground"
                >
                  Full name
                </label>
                <Input
                  id="auth-name"
                  type="text"
                  placeholder="Alex Mercer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-foreground"
              >
                Email
              </label>
              <Input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-foreground"
              >
                Password
              </label>
              <Input
                id="auth-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {!isLogin && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Confirm password
                </label>
                <Input
                  id="auth-confirm-password"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <Button type="submit" className="w-full cursor-pointer">
              {isLogin ? "Sign in" : "Create account"}
            </Button>
          </form>

          {isLogin && demoUser && (
            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px]">
                  {demoUser.email} / {demoUser.password}
                </span>
                <button
                  type="button"
                  onClick={() => handleFillDemo(demoUser)}
                  className="shrink-0 cursor-pointer font-medium text-primary hover:underline"
                >
                  Use demo
                </button>
              </div>
              {demoAdmin && (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[11px]">
                    {demoAdmin.email} / {demoAdmin.password}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleFillDemo(demoAdmin)}
                    className="shrink-0 cursor-pointer font-medium text-primary hover:underline"
                  >
                    Use admin
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {isLogin ? (
              <>
                No account?{" "}
                <Link
                  href="/register"
                  className="font-medium text-primary hover:underline"
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary hover:underline"
                >
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>
      </main>

      <Footer variant="minimal" maxWidthClass="max-w-4xl" />
    </div>
  );
}
