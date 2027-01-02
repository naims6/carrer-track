"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useSyncedRoadmaps } from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useCustomRoadmaps } from "@/features/roadmap/context/CustomRoadmapsContext";
import { useRoadmapProgress } from "@/features/roadmap/context/RoadmapProgressContext";
import {
  getTrackProgress,
  type CustomRoadmapTrack,
} from "@/features/roadmap/data";
import { TRACK_ACCENT_META } from "@/features/roadmap/lib/node-theme";
import { cn } from "@/lib/utils";
import { DeleteRoadmapDialog } from "./DeleteRoadmapDialog";

export function RoadmapHub() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { isNodeLearned } = useRoadmapProgress();
  const { customRoadmaps, createRoadmap, deleteRoadmap } = useCustomRoadmaps();
  const syncedRoadmaps = useSyncedRoadmaps();

  const [deletingRoadmap, setDeletingRoadmap] =
    useState<CustomRoadmapTrack | null>(null);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!deletedNotice) return;
    const timer = window.setTimeout(() => setDeletedNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [deletedNotice]);

  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    const created = createRoadmap({
      title: "Untitled Roadmap",
      accent: "sky",
    });
    if (created) {
      router.push(`/roadmap/custom/${created.id}?edit=true`);
    }
  };

  return (
    <>
      <PageShell mainClassName="sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">Roadmaps</h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Follow a curated career track or build your own learning path.
            </p>
          </div>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreate}
              className="cursor-pointer shadow-xs"
            >
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Create Roadmap
            </Button>
          </div>

          {/* User-created custom roadmaps first */}
          <section className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-muted-foreground">
                My Custom Roadmaps
              </h2>
              {customRoadmaps.length > 0 && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {customRoadmaps.length}{" "}
                  {customRoadmaps.length === 1 ? "roadmap" : "roadmaps"}
                </span>
              )}
            </div>

            {customRoadmaps.length === 0 ? (
              <Card
                className="border-dashed border-border/80 bg-card/70 py-0 backdrop-blur-md dark:border-border/70 dark:bg-card/65"
              >
                <CardContent className="flex flex-col items-start justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">
                      Build your own learning path
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Create a custom roadmap, add topics, and track your
                      progress.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleOpenCreate}
                    className="shrink-0 cursor-pointer"
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    New Roadmap
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {customRoadmaps.map((track) => {
                  const accent = TRACK_ACCENT_META[track.accent];
                  const progress = getTrackProgress(track, isNodeLearned);

                  return (
                    <Card
                      key={track.id}
                      className="group relative h-full border-border/75 bg-card/80 py-0 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-md transition-all duration-150 hover:border-primary/35 hover:bg-card/95 hover:shadow-[0_8px_24px_-14px_rgba(15,23,42,0.16)] focus-within:ring-2 focus-within:ring-ring dark:border-border/70 dark:bg-card/75 dark:shadow-[0_1px_3px_rgba(0,0,0,0.25)] dark:hover:border-primary/40 dark:hover:bg-card/90 dark:hover:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.55)]"
                    >
                      <CardContent className="flex h-full flex-col justify-between gap-3.5 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/roadmap/custom/${track.id}`}
                            className="flex min-w-0 flex-1 items-center gap-2 focus:outline-none after:absolute after:inset-0 after:rounded-xl"
                          >
                            <span
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-full",
                                accent.dotClass
                              )}
                            />
                            <h3 className="truncate text-sm font-semibold tracking-tight">
                              {track.title}
                            </h3>
                          </Link>

                          <div className="relative z-10 flex shrink-0 items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${track.title}`}
                              onClick={() =>
                                router.push(`/roadmap/custom/${track.id}?edit=true`)
                              }
                              className="cursor-pointer text-muted-foreground hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${track.title}`}
                              onClick={() => setDeletingRoadmap(track)}
                              className="cursor-pointer text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Progress
                            value={progress.percentage}
                            className="h-1.5"
                            indicatorClassName={accent.progressClass}
                          />
                          <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                            <span>
                              {progress.completed} / {progress.total} learned
                            </span>
                            <span>{progress.percentage}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Built-in career roadmaps */}
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">
              Career Roadmaps
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {syncedRoadmaps.map((track) => {
                const accent = TRACK_ACCENT_META[track.accent];
                const progress = getTrackProgress(track, isNodeLearned);

                return (
                  <Link
                    key={track.id}
                    href={`/roadmap/${track.id}`}
                    className="group block focus-visible:outline-none"
                  >
                    <Card className="h-full border-border/75 bg-card/80 py-0 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-md transition-all duration-150 group-hover:border-primary/35 group-hover:bg-card/95 group-hover:shadow-[0_8px_24px_-14px_rgba(15,23,42,0.16)] group-focus-visible:ring-2 group-focus-visible:ring-ring dark:border-border/70 dark:bg-card/75 dark:shadow-[0_1px_3px_rgba(0,0,0,0.25)] dark:group-hover:border-primary/40 dark:group-hover:bg-card/90 dark:group-hover:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.55)]">
                      <CardContent className="flex h-full flex-col justify-between gap-3.5 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-full",
                                accent.dotClass
                              )}
                            />
                            <h3 className="truncate text-sm font-semibold tracking-tight">
                              {track.title}
                            </h3>
                          </div>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Progress
                            value={progress.percentage}
                            className="h-1.5"
                            indicatorClassName={accent.progressClass}
                          />
                          <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                            <span>
                              {progress.completed} / {progress.total} learned
                            </span>
                            <span>{progress.percentage}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
      </PageShell>

      <DeleteRoadmapDialog
        open={Boolean(deletingRoadmap)}
        roadmapTitle={deletingRoadmap?.title ?? null}
        onOpenChange={(open) => {
          if (!open) setDeletingRoadmap(null);
        }}
        onConfirm={() => {
          if (!deletingRoadmap) return;
          const title = deletingRoadmap.title;
          deleteRoadmap(deletingRoadmap.id);
          setDeletedNotice(title);
        }}
      />

      {deletedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs text-foreground shadow-md animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="h-3 w-3" aria-hidden="true" />
          </span>
          <span>
            Deleted <span className="font-medium">{deletedNotice}</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss notification"
            onClick={() => setDeletedNotice(null)}
            className="ml-1"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      )}
    </>
  );
}
