"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Map,
  Menu,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { useAuth } from "@/features/auth/context/AuthContext";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roadmaps", label: "Roadmaps", icon: Map },
  { href: "/admin/questions", label: "Questions", icon: BookOpen },
  { href: "/admin/stories", label: "Stories", icon: FileText },
];

function AdminNavList({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Button
            key={item.href}
            asChild
            variant={isActive ? "soft" : "ghost"}
            className="w-full justify-start"
          >
            <Link href={item.href} onClick={onNavigate}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentItem =
    ADMIN_NAV_ITEMS.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    ) ?? ADMIN_NAV_ITEMS[0];

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
          <BrandLogo />
          <Badge variant="soft">Admin</Badge>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <AdminNavList pathname={pathname} />
        </div>

        <div className="border-t border-border p-3">
          <Button asChild variant="outline" className="w-full justify-start">
            <Link href="/">
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span>View Live Site</span>
            </Link>
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-border bg-sidebar text-sidebar-foreground">
            <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
              <div className="flex items-center gap-2">
                <BrandLogo />
                <Badge variant="soft">Admin</Badge>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close admin menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <AdminNavList
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>

            <div className="border-t border-border p-3">
              <Button
                asChild
                variant="outline"
                className="w-full justify-start"
              >
                <Link href="/" onClick={() => setMobileOpen(false)}>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  <span>View Live Site</span>
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-serif text-base font-semibold tracking-tight sm:text-lg">
                {currentItem.label}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link href="/">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Live Site</span>
              </Link>
            </Button>
            <ThemeToggle />
            {user && <UserMenu user={user} onLogout={logout} />}
          </div>
        </header>

        <main
          className={cn(
            "mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 lg:px-8"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
