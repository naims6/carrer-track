"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { LogoLoader } from "@/components/LogoLoader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/features/auth/context/AuthContext";

export function AdminGuard({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const target = encodeURIComponent(pathname || "/admin");
      router.replace(`/login?redirect=${target}&reason=auth-required`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <>
        <LogoLoader fullScreen className="fixed inset-0 z-50" />
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  if (user?.accountRole !== "admin") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md" padding="default">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <CardTitle>Admin access required</CardTitle>
            </div>
            <CardDescription>
              Your account ({user?.email}) does not have administrator
              permissions to view this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Sign in with an administrator account or return to the main
              application.
            </p>
          </CardContent>
          <CardFooter className="gap-2">
            <Button asChild variant="default">
              <Link href="/">Back to App</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/login">Switch Account</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
