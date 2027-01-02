"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Home,
  LayoutDashboard,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Upload,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { useAuth } from "@/features/auth/context/AuthContext";
import { cn } from "@/lib/utils";

interface NavSubItem {
  href: string;
  label: string;
  exact?: boolean;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  children?: NavSubItem[];
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  {
    href: "/admin/roadmaps",
    label: "Roadmaps",
    icon: Map,
    children: [
      { href: "/admin/roadmaps", label: "All Roadmaps", exact: true },
      { href: "/admin/roadmaps/new", label: "Create Roadmap" },
    ],
  },
  {
    href: "/admin/questions",
    label: "Questions",
    icon: BookOpen,
    children: [
      { href: "/admin/questions", label: "All Questions", exact: true },
      { href: "/admin/questions/new", label: "Add Question" },
      { href: "/admin/questions/bulk", label: "Bulk Import" },
    ],
  },
  {
    href: "/admin/stories",
    label: "Stories",
    icon: FileText,
    children: [
      { href: "/admin/stories", label: "All Stories", exact: true },
      { href: "/admin/stories/new", label: "Create Story" },
    ],
  },
];

interface QuickActionItem {
  label: string;
  description: string;
  href: string;
  icon: typeof LayoutDashboard;
  keywords: string;
}

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    label: "Overview",
    description: "Admin KPIs and platform summary",
    href: "/admin",
    icon: LayoutDashboard,
    keywords: "dashboard home stats",
  },
  {
    label: "Users",
    description: "Manage accounts, roles, and statuses",
    href: "/admin/users",
    icon: Users,
    keywords: "accounts members roles",
  },
  {
    label: "All Roadmaps",
    description: "Edit levels, nodes, and topics",
    href: "/admin/roadmaps",
    icon: Map,
    keywords: "tracks career fullstack devops ai",
  },
  {
    label: "Create Roadmap",
    description: "Build a new career roadmap",
    href: "/admin/roadmaps/new",
    icon: Plus,
    keywords: "new track roadmap",
  },
  {
    label: "All Questions",
    description: "Browse and filter interview questions",
    href: "/admin/questions",
    icon: BookOpen,
    keywords: "interview qna topics",
  },
  {
    label: "Add Question",
    description: "Create a single interview question",
    href: "/admin/questions/new",
    icon: Plus,
    keywords: "new question qna",
  },
  {
    label: "Bulk Import Questions",
    description: "Paste from ChatGPT, Google Docs, or JSON",
    href: "/admin/questions/bulk",
    icon: Upload,
    keywords: "chatgpt google docs markdown batch import",
  },
  {
    label: "All Stories",
    description: "Browse published and draft tech stories",
    href: "/admin/stories",
    icon: FileText,
    keywords: "articles history",
  },
  {
    label: "Create Story",
    description: "Author a new tech story",
    href: "/admin/stories/new",
    icon: Plus,
    keywords: "new story article",
  },
];

function isRouteActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function buildBreadcrumbs(pathname: string): { label: string; href: string }[] {
  const crumbs: { label: string; href: string }[] = [
    { label: "Admin", href: "/admin" },
  ];

  if (pathname === "/admin") {
    crumbs.push({ label: "Overview", href: "/admin" });
    return crumbs;
  }

  const segments = pathname.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  let acc = "/admin";

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    acc += `/${seg}`;

    if (seg === "users") crumbs.push({ label: "Users", href: acc });
    else if (seg === "roadmaps") crumbs.push({ label: "Roadmaps", href: acc });
    else if (seg === "questions") crumbs.push({ label: "Questions", href: acc });
    else if (seg === "stories") crumbs.push({ label: "Stories", href: acc });
    else if (seg === "new") {
      const parent = segments[i - 1];
      const label =
        parent === "questions"
          ? "Add Question"
          : parent === "stories"
            ? "Create Story"
            : parent === "roadmaps"
              ? "Create Roadmap"
              : "Create";
      crumbs.push({ label, href: acc });
    } else if (seg === "bulk") {
      crumbs.push({ label: "Bulk Import", href: acc });
    } else if (seg === "edit") {
      crumbs.push({ label: "Edit", href: acc });
    } else {
      crumbs.push({ label: decodeURIComponent(seg), href: acc });
    }
  }

  return crumbs;
}

function AdminNavList({
  pathname,
  collapsed = false,
  onNavigate,
}: {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );

  const toggleGroup = (href: string, currentlyExpanded: boolean) => {
    setExpandedGroups((prev) => ({ ...prev, [href]: !currentlyExpanded }));
  };

  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isGroupActive = isRouteActive(pathname, item.href, item.exact);
        const isExpanded = expandedGroups[item.href] ?? isGroupActive;

        if (collapsed) {
          return (
            <Button
              key={item.href}
              asChild
              variant={isGroupActive ? "soft" : "ghost"}
              size="icon"
              className="mx-auto w-10"
              title={item.label}
            >
              <Link href={item.href} onClick={onNavigate}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="sr-only">{item.label}</span>
              </Link>
            </Button>
          );
        }

        if (!hasChildren) {
          return (
            <Button
              key={item.href}
              asChild
              variant={isGroupActive ? "soft" : "ghost"}
              className="w-full justify-start"
            >
              <Link href={item.href} onClick={onNavigate}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
              </Link>
            </Button>
          );
        }

        return (
          <div key={item.href} className="space-y-1">
            <Button
              type="button"
              variant={isGroupActive ? "soft" : "ghost"}
              className="w-full justify-start"
              onClick={() => toggleGroup(item.href, isExpanded)}
              aria-expanded={isExpanded}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
                  !isExpanded && "-rotate-90"
                )}
              />
            </Button>

            {isExpanded && item.children && (
              <div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-3">
                {item.children.map((sub) => {
                  const subActive = isRouteActive(pathname, sub.href, sub.exact);
                  return (
                    <Button
                      key={sub.href}
                      asChild
                      variant={subActive ? "soft" : "ghost"}
                      size="sm"
                      className="w-full justify-start"
                    >
                      <Link href={sub.href} onClick={onNavigate}>
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);

  const filteredActions = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return QUICK_ACTIONS;
    return QUICK_ACTIONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [commandQuery]);

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-16" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border",
            sidebarCollapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
          )}
        >
          {sidebarCollapsed ? (
            <Link
              href="/admin"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 font-serif text-sm font-bold text-primary"
              title="Admin Overview"
            >
              A
            </Link>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <BrandLogo />
              <Badge variant="soft">Admin</Badge>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <AdminNavList pathname={pathname} collapsed={sidebarCollapsed} />
        </div>

        <div className="border-t border-border p-3">
          {sidebarCollapsed ? (
            <Button
              asChild
              variant="outline"
              size="icon"
              className="mx-auto w-10"
              title="View Live Site"
            >
              <Link href="/">
                <ExternalLink className="h-4 w-4 shrink-0" />
                <span className="sr-only">View Live Site</span>
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/">
                <ExternalLink className="h-4 w-4 shrink-0" />
                <span>View Live Site</span>
              </Link>
            </Button>
          )}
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
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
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

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setSidebarCollapsed((prev) => !prev)}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden w-full max-w-sm justify-between text-muted-foreground sm:inline-flex"
              onClick={() => {
                setCommandQuery("");
                setCommandOpen(true);
              }}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Search pages, actions...</span>
              </span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Ctrl K
              </kbd>
            </Button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="sm:hidden"
              aria-label="Quick search"
              onClick={() => {
                setCommandQuery("");
                setCommandOpen(true);
              }}
            >
              <Search className="h-4 w-4" />
            </Button>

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

        <main className="mx-auto w-full max-w-[1680px] flex-1 px-3 py-5 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link
              href="/admin"
              className="inline-flex items-center hover:text-foreground"
              aria-label="Admin home"
            >
              <Home className="h-3.5 w-3.5" />
            </Link>
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Fragment key={`${crumb.href}-${index}`}>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  {isLast ? (
                    <span className="font-medium text-foreground">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="transition-colors hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </Fragment>
              );
            })}
          </nav>

          {children}
        </main>
      </div>

      {/* Ctrl+K Command Palette */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Quick Jump</DialogTitle>
            <DialogDescription>
              Jump to any admin section or creation workflow.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Type a page or action (e.g. bulk, story, roadmap)..."
                className="pl-9"
              />
            </div>

            <div className="max-h-72 space-y-1 overflow-y-auto">
              {filteredActions.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No matching pages or actions.
                </p>
              ) : (
                filteredActions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        router.push(item.href);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.label}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
