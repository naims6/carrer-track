"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Map, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getAdminRoadmaps,
  saveAdminRoadmaps,
} from "@/features/admin/lib/content-store";
import type { RoadmapAccent, RoadmapTrack } from "@/features/roadmap/data";
import { TRACK_ACCENT_META } from "@/features/roadmap/lib/node-theme";
import { cn } from "@/lib/utils";

const ACCENT_OPTIONS: { value: RoadmapAccent; label: string }[] = [
  { value: "sky", label: "Sky" },
  { value: "violet", label: "Violet" },
  { value: "amber", label: "Amber" },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function CreateAdminRoadmapPage() {
  const router = useRouter();
  const [existingTracks] = useState<RoadmapTrack[]>(() => getAdminRoadmaps());
  const [title, setTitle] = useState("");
  const [accent, setAccent] = useState<RoadmapAccent>("sky");
  const [templateId, setTemplateId] = useState<string>("blank");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Roadmap title is required.");
      return;
    }

    const baseId = slugify(trimmed) || `roadmap-${Date.now()}`;
    const uniqueId = existingTracks.some((t) => t.id === baseId)
      ? `${baseId}-${Date.now().toString().slice(-4)}`
      : baseId;

    const template =
      templateId !== "blank"
        ? existingTracks.find((t) => t.id === templateId)
        : undefined;

    const today = new Date().toISOString().slice(0, 10);

    const newTrack: RoadmapTrack = template
      ? {
          ...template,
          id: uniqueId,
          title: trimmed,
          accent,
          lastUpdated: today,
          nodes: template.nodes.map((n, idx) => ({
            ...n,
            id: `${uniqueId}-node-${idx + 1}`,
          })),
        }
      : {
          id: uniqueId,
          title: trimmed,
          accent,
          lastUpdated: today,
          levels: [
            {
              level: 1,
              slug: "level-1",
              title: "Level 1: Foundations",
              summary: "Core concepts and prerequisites.",
            },
          ],
          nodes: [],
          edges: [],
        };

    saveAdminRoadmaps([...existingTracks, newTrack]);
    router.push(`/admin/roadmaps?track=${encodeURIComponent(uniqueId)}`);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Create Roadmap
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Start from a blank slate or clone an existing career track.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/roadmaps">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Roadmaps</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Map className="h-4 w-4 text-muted-foreground" />
            <span>Roadmap Details</span>
          </CardTitle>
          <CardDescription>
            After creating, you will open the full level & node editor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="new-roadmap-title"
                className="text-xs font-medium text-foreground"
              >
                Roadmap Title
              </label>
              <Input
                id="new-roadmap-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Backend Engineering 2027"
                maxLength={70}
                autoFocus
                required
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-foreground">
                Accent Color
              </span>
              <div className="grid grid-cols-3 gap-2">
                {ACCENT_OPTIONS.map((opt) => {
                  const meta = TRACK_ACCENT_META[opt.value];
                  const selected = accent === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAccent(opt.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                        selected
                          ? "border-primary bg-accent text-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span
                        className={cn("h-3 w-3 rounded-full", meta.dotClass)}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Starting Template
              </label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose template" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blank">
                    Blank Roadmap (1 empty level)
                  </SelectItem>
                  {existingTracks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      Clone: {t.title} ({t.nodes.length} steps)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button asChild type="button" variant="outline">
                <Link href="/admin/roadmaps">Cancel</Link>
              </Button>
              <Button type="submit">
                <Plus className="h-4 w-4" />
                <span>Create &amp; Open Editor</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
