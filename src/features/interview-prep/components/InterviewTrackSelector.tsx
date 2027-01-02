"use client";

import Link from "next/link";
import {
  BrainCircuit,
  Code2,
  Container,
  type LucideIcon,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  useSyncedTopics,
  useSyncedTracks,
} from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useReadProgress } from "@/features/interview-prep/context/ReadProgressContext";
import type { CareerTrackId } from "@/features/interview-prep/data";
import { getOverallProgress } from "@/features/interview-prep/data/progress";
import { cn } from "@/lib/utils";

interface TrackVisualMeta {
  icon: LucideIcon;
  isNew?: boolean;
  waveBgClassName: string;
  waveLayers: [string, string, string, string];
  iconGlowClassName: string;
  iconColorClassName: string;
}

const DEFAULT_TRACK_VISUAL: TrackVisualMeta = {
  icon: Code2,
  waveBgClassName: "bg-[#0f766e]",
  waveLayers: ["#14b8a6", "#0d9488", "#0f766e", "#facc15"],
  iconGlowClassName:
    "bg-white/20 border-white/30 shadow-[0_8px_24px_rgba(15,118,110,0.45)]",
  iconColorClassName: "text-white",
};

const TRACK_VISUALS: Record<CareerTrackId, TrackVisualMeta> = {
  fullstack: {
    icon: Code2,
    waveBgClassName: "bg-[#2563eb]",
    waveLayers: ["#3b82f6", "#1d4ed8", "#1e40af", "#facc15"],
    iconGlowClassName: "bg-white/20 border-white/30 shadow-[0_8px_24px_rgba(30,64,175,0.45)]",
    iconColorClassName: "text-white",
  },
  devops: {
    icon: Container,
    waveBgClassName: "bg-[#27272a]",
    waveLayers: ["#3f3f46", "#27272a", "#18181b", "#eab308"],
    iconGlowClassName: "bg-white/15 border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.45)]",
    iconColorClassName: "text-amber-300",
  },
  "ai-engineer": {
    icon: BrainCircuit,
    isNew: true,
    waveBgClassName: "bg-[#1e293b]",
    waveLayers: ["#334155", "#1e293b", "#0f172a", "#3b82f6"],
    iconGlowClassName: "bg-white/15 border-white/25 shadow-[0_8px_24px_rgba(15,23,42,0.5)]",
    iconColorClassName: "text-sky-300",
  },
};

function TrackWaveBanner({ meta }: { meta: TrackVisualMeta }) {
  const Icon = meta.icon;
  const [layer1, layer2, layer3, accentLayer] = meta.waveLayers;

  return (
    <div
      className={cn(
        "relative h-42 w-full overflow-hidden select-none",
        meta.waveBgClassName
      )}
    >
      {/* Layered organic SVG waves */}
      <svg
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-105"
      >
        <path
          d="M0,45 C75,20 140,70 220,42 C295,16 345,50 400,32 L400,180 L0,180 Z"
          fill={layer1}
          opacity="0.85"
        />
        <path
          d="M0,78 C85,105 155,55 245,84 C315,106 360,72 400,86 L400,180 L0,180 Z"
          fill={layer2}
          opacity="0.9"
        />
        <path
          d="M0,112 C95,88 180,132 275,108 C335,92 370,118 400,104 L400,180 L0,180 Z"
          fill={layer3}
          opacity="0.92"
        />
        <path
          d="M0,136 C105,112 195,152 295,126 C345,114 378,128 400,120 L400,180 L0,180 Z"
          fill={accentLayer}
        />
      </svg>

      {/* Top-right New pill */}
      {meta.isNew && (
        <div className="absolute top-0 right-0 z-10 rounded-bl-xl bg-card px-3.5 py-1 text-xs font-semibold tracking-wide text-card-foreground shadow-xs">
          New
        </div>
      )}

      {/* Centered frosted icon */}
      <div className="relative z-10 flex h-full items-center justify-center pb-3">
        <div
          className={cn(
            "flex h-15 w-15 items-center justify-center rounded-2xl border backdrop-blur-md transition-transform duration-300 group-hover:scale-110",
            meta.iconGlowClassName
          )}
        >
          <Icon className={cn("h-7 w-7", meta.iconColorClassName)} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function InterviewTrackSelector() {
  const { isAuthenticated } = useAuth();
  const { readIds } = useReadProgress();
  const syncedTracks = useSyncedTracks();
  const syncedTopics = useSyncedTopics();
  const overall = getOverallProgress(readIds, syncedTracks, syncedTopics);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-background text-foreground">
      <AppHeader sticky />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Interview Questions
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Structured interview Q&amp;A tracks to get you interview ready.
          </p>
        </div>

        <section aria-labelledby="career-tracks-heading">
          <h2
            id="career-tracks-heading"
            className="mb-5 text-lg font-semibold tracking-tight sm:text-xl"
          >
            Career Tracks
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {overall.tracks.map((trackProgress) => {
              const { track, href, topics, read, total, percentage } =
                trackProgress;
              const visual = TRACK_VISUALS[track.id] ?? DEFAULT_TRACK_VISUAL;

              return (
                <Link
                  key={track.id}
                  href={href}
                  className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <Card className="h-full gap-0 overflow-hidden rounded-2xl border-border/80 bg-card py-0 shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:border-primary/45 group-hover:shadow-xl">
                    {/* Top wavy visual banner */}
                    <div className="relative">
                      <TrackWaveBanner meta={visual} />

                      {/* Bottom-left notched count tab */}
                      <div className="relative z-10 -mt-7 inline-flex items-center rounded-tr-xl bg-card px-4 pt-2.5 pb-1">
                        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase tabular-nums">
                          {total} {total === 1 ? "Question" : "Questions"}
                          {" · "}
                          {topics.length}{" "}
                          {topics.length === 1 ? "Topic" : "Topics"}
                        </span>
                      </div>
                    </div>

                    {/* Card body */}
                    <CardContent className="flex flex-1 flex-col justify-between gap-4 px-4 pt-2 pb-5">
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                          {track.label}
                        </h3>
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {track.description}
                        </p>
                      </div>

                      {isAuthenticated && (
                        <div className="space-y-1.5 border-t border-border/60 pt-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground tabular-nums">
                              {read}/{total} read
                            </span>
                            <span className="font-semibold text-primary tabular-nums">
                              {percentage}%
                            </span>
                          </div>
                          <Progress value={percentage} className="h-1.5" />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer
        maxWidthClass="max-w-7xl"
        className="border-t border-border bg-card/40"
      />
    </div>
  );
}
