"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bot,
  Braces,
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Code2,
  Container,
  FileCode2,
  Globe,
  Home,
  LayoutGrid,
  type LucideIcon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useSyncedTopics,
  useSyncedTracks,
} from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useReadProgress } from "@/features/interview-prep/context/ReadProgressContext";
import {
  CareerTrackId,
  getTopicsForTrack,
  getTrackForPath,
} from "@/features/interview-prep/data";
import { getTopicProgress } from "@/features/interview-prep/data/progress";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onExpand?: () => void;
  onClose: () => void;
}

function TopicProgressRing({
  percentage,
  read,
  total,
}: {
  percentage: number;
  read: number;
  total: number;
}) {
  const radius = 6.5;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const isComplete = total > 0 && read === total;

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      title={`${read}/${total} read (${percentage}%)`}
      aria-label={`${percentage}% read`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 18 18"
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="9"
          cy="9"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          className="text-muted-foreground/25"
        />
        {percentage > 0 && (
          <circle
            cx="9"
            cy="9"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={cn(
              "transition-all duration-300",
              isComplete ? "text-success" : "text-primary"
            )}
          />
        )}
      </svg>
    </span>
  );
}

const TRACK_ICON: Record<CareerTrackId, LucideIcon> = {
  fullstack: Code2,
  devops: Container,
  "ai-engineer": BrainCircuit,
};

const TOPIC_ICON: Record<string, LucideIcon> = {
  html: Globe,
  css: Palette,
  javascript: Braces,
  docker: Container,
  llms: Bot,
};

function getSectionIcon(slug: string) {
  if (slug.includes("fundamental")) return Code2;
  if (slug.includes("layout") || slug.includes("dom")) return LayoutGrid;
  if (slug.includes("async")) return Workflow;
  if (slug.includes("form") || slug.includes("accessibility")) return FileCode2;
  return Sparkles;
}

export function Sidebar({
  isOpen,
  isCollapsed = false,
  onToggleCollapse,
  onExpand,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { readIds } = useReadProgress();
  const [query, setQuery] = useState("");
  const [manualToggles, setManualToggles] = useState<Record<string, boolean>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (isCollapsed) {
          onExpand?.();
          setTimeout(() => searchInputRef.current?.focus(), 180);
        } else {
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCollapsed, onExpand]);

  const syncedTracks = useSyncedTracks();
  const syncedTopics = useSyncedTopics();
  const track = getTrackForPath(pathname, syncedTracks);
  const trackTopics = getTopicsForTrack(track, syncedTopics);
  const normalizedQuery = query.trim().toLowerCase();

  const filteredTopics = trackTopics.filter((topic) => {
    if (!normalizedQuery) return true;
    const matchesTopic =
      topic.name.toLowerCase().includes(normalizedQuery) ||
      topic.slug.toLowerCase().includes(normalizedQuery) ||
      topic.aliases.some((alias) => alias.includes(normalizedQuery));
    const matchesSection = topic.sections?.some((section) =>
      section.name.toLowerCase().includes(normalizedQuery)
    );
    return matchesTopic || Boolean(matchesSection);
  });

  const trackHomeHref = `/${track}`;
  const isOverviewActive = pathname === trackHomeHref;

  const handleCollapsedSearchClick = () => {
    onExpand?.();
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 180);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {isCollapsed && (
        <div className="fixed left-4 top-[69px] z-20 hidden items-center gap-1 rounded-lg border border-border bg-card/95 p-1 shadow-xs backdrop-blur-xs sm:left-6 md:inline-flex min-[1440px]:left-[calc((100vw-1440px)/2+1.5rem)]">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleCollapsedSearchClick}
            aria-label="Search technologies"
            title="Search technologies"
          >
            <Search className="h-4 w-4" />
          </Button>
        </div>
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col overflow-x-hidden border-r border-border bg-card transition-transform duration-200 ease-in-out md:static md:z-auto md:sticky md:top-[57px] md:h-[calc(100dvh-57px)] md:shrink-0 md:translate-x-0 md:transition-[width] md:duration-200 md:ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full",
          isCollapsed
            ? "overflow-y-hidden md:w-0 md:border-r-0"
            : "overflow-y-auto md:w-[260px] lg:w-[280px]"
        )}
      >

        {/* Expanded Sidebar Content */}
        <div
          aria-hidden={isCollapsed}
          className={cn(
            "flex min-w-[260px] flex-1 flex-col transition-opacity duration-150 lg:min-w-[280px]",
            isCollapsed && "md:pointer-events-none md:opacity-0"
          )}
        >
          {/* Sidebar Top Row: Career Track + Collapse/Close Button */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-serif text-sm font-bold tracking-tight text-foreground">
              Career Track
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden md:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onClose}
              aria-label="Close topics menu"
              className="md:hidden"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Track Selector & Topic Search */}
          <div className="space-y-2.5 border-b border-border px-3.5 py-3.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search technology"
                className="h-8 bg-background pl-8 pr-14 text-[13px] md:text-[13px]"
              />
              {query ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-0.5"
                >
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
                    Ctrl
                  </kbd>
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
                    K
                  </kbd>
                </span>
              )}
            </div>

            <Select
              value={track}
              onValueChange={(value) => {
                const nextTrack = value as CareerTrackId;
                setQuery("");
                router.push(`/${nextTrack}`);
                onClose();
              }}
            >
              <SelectTrigger
                aria-label="Select career track"
                className="w-full cursor-pointer bg-background text-[13px] font-medium text-foreground"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {syncedTracks.map((item) => {
                  const TrackIcon = TRACK_ICON[item.id] ?? Code2;
                  return (
                    <SelectItem
                      key={item.id}
                      value={item.id}
                      className="cursor-pointer text-[13px]"
                    >
                      <span className="flex items-center gap-2">
                        <TrackIcon
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Topics" className="flex-1 space-y-4 px-3 py-4">
            <div>
              <Link
                href={trackHomeHref}
                onClick={onClose}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors duration-150",
                  isOverviewActive
                    ? "bg-primary/10 font-medium text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Track Overview</span>
              </Link>
            </div>

            <div>
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Technologies
              </div>
              {filteredTopics.length > 0 ? (
                <div className="space-y-1">
                  {filteredTopics.map((topic) => {
                    const href = `/${track}/${topic.slug}`;
                    const isExactActive = pathname === href;
                    const isWithinTopic =
                      pathname === href || pathname.startsWith(`${href}/`);
                    const hasSections = Boolean(topic.sections?.length);
                    const showSections =
                      hasSections &&
                      (normalizedQuery
                        ? true
                        : (manualToggles[topic.slug] ?? isWithinTopic));

                    const topicProgress = isAuthenticated
                      ? getTopicProgress(topic, readIds)
                      : null;
                    const TopicIcon = TOPIC_ICON[topic.slug] ?? BookOpen;

                    return (
                      <div key={topic.slug}>
                        <div className="flex items-center gap-0.5">
                          <Link
                            href={href}
                            onClick={onClose}
                            className={cn(
                              "relative flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors duration-150",
                              isExactActive
                                ? "bg-primary/10 font-medium text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                                : isWithinTopic
                                  ? "font-medium text-foreground hover:bg-accent/60"
                                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <TopicIcon
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{topic.name}</span>
                            </span>
                            {topicProgress && (
                              <TopicProgressRing
                                percentage={topicProgress.percentage}
                                read={topicProgress.read}
                                total={topicProgress.total}
                              />
                            )}
                          </Link>

                          {hasSections && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setManualToggles((prev) => ({
                                  ...prev,
                                  [topic.slug]: !showSections,
                                }))
                              }
                              aria-label={
                                showSections
                                  ? `Collapse ${topic.name} sections`
                                  : `Expand ${topic.name} sections`
                              }
                              aria-expanded={showSections}
                              className="shrink-0 cursor-pointer text-muted-foreground"
                            >
                              {showSections ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          )}
                        </div>

                        {showSections && topic.sections && (
                          <div className="mt-1 ml-4 space-y-0.5 border-l border-border pl-2.5">
                            {topic.sections.map((section) => {
                              const sectionHref = `${href}/${section.slug}`;
                              const isSectionActive = pathname === sectionHref;
                              const SectionIcon = getSectionIcon(section.slug);
                              return (
                                <Link
                                  key={section.slug}
                                  href={sectionHref}
                                  onClick={onClose}
                                  className={cn(
                                    "relative flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors duration-150",
                                    isSectionActive
                                      ? "bg-primary/10 font-medium text-primary before:absolute before:inset-y-1.5 before:-left-[11px] before:w-0.5 before:rounded-full before:bg-primary"
                                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                                  )}
                                >
                                  <SectionIcon
                                    className="h-3.5 w-3.5 shrink-0 opacity-80"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{section.name}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="px-2.5 py-2 text-[13px] text-muted-foreground">
                  No matching tech found.
                </p>
              )}
            </div>
          </nav>
        </div>
      </aside>
    </>
  );
}
