"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import {
  getAdminStories,
  saveAdminStories,
} from "@/features/admin/lib/content-store";
import { STORY_CATEGORIES } from "@/features/stories/data/seed";
import type {
  StoryCategory,
  StoryChapter,
  StoryMilestone,
  StoryStatus,
  TechStory,
} from "@/features/stories/data/types";

interface StoryEditorPageProps {
  mode: "create" | "edit";
  initialSlug?: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function StoryEditorPage({ mode, initialSlug }: StoryEditorPageProps) {
  const router = useRouter();
  const [stories, setStories] = useState<TechStory[]>(() => getAdminStories());

  const existingStory = useMemo(
    () =>
      mode === "edit" && initialSlug
        ? stories.find((s) => s.slug === initialSlug)
        : undefined,
    [mode, initialSlug, stories]
  );

  const [name, setName] = useState(existingStory?.name ?? "");
  const [slug, setSlug] = useState(existingStory?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [year, setYear] = useState(String(existingStory?.year ?? 2024));
  const [category, setCategory] = useState<StoryCategory>(
    existingStory?.category ?? STORY_CATEGORIES[0]
  );
  const [status, setStatus] = useState<StoryStatus>(
    existingStory?.status ?? "published"
  );
  const [origin, setOrigin] = useState(existingStory?.origin ?? "");
  const [creators, setCreators] = useState(
    existingStory?.creators.join(", ") ?? ""
  );
  const [readingTime, setReadingTime] = useState(
    String(existingStory?.readingTimeMinutes ?? 6)
  );
  const [tagline, setTagline] = useState(existingStory?.tagline ?? "");
  const [problemSolved, setProblemSolved] = useState(
    existingStory?.problemSolved ?? ""
  );
  const [chapters, setChapters] = useState<StoryChapter[]>(
    existingStory?.chapters ?? []
  );
  const [milestones, setMilestones] = useState<StoryMilestone[]>(
    existingStory?.milestones ?? []
  );
  const [error, setError] = useState<string | null>(null);

  if (mode === "edit" && !existingStory) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Story not found</CardTitle>
          <CardDescription>
            This story may have been deleted or renamed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/admin/stories">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to All Stories</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched && mode === "create") {
      setSlug(slugify(value));
    }
  };

  const addChapter = () => {
    setChapters((prev) => [
      ...prev,
      {
        id: `chapter-${Date.now()}-${prev.length + 1}`,
        heading: "",
        paragraphs: [""],
        highlight: "",
      },
    ]);
  };

  const updateChapter = (index: number, patch: Partial<StoryChapter>) => {
    setChapters((prev) =>
      prev.map((ch, idx) => (idx === index ? { ...ch, ...patch } : ch))
    );
  };

  const moveChapter = (index: number, dir: "up" | "down") => {
    const target = dir === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= chapters.length) return;
    const next = [...chapters];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setChapters(next);
  };

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      { year: String(new Date().getFullYear()), title: "", description: "" },
    ]);
  };

  const updateMilestone = (index: number, patch: Partial<StoryMilestone>) => {
    setMilestones((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, ...patch } : m))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const resolvedSlug = slugify(slug || trimmedName);
    if (!trimmedName || !resolvedSlug) {
      setError("Story name and slug are required.");
      return;
    }

    const duplicate = stories.some(
      (s) =>
        s.slug === resolvedSlug &&
        (mode === "create" || s.slug !== existingStory?.slug)
    );
    if (duplicate) {
      setError("A story with this slug already exists.");
      return;
    }

    const parsedYear = Number(year);
    const parsedReadingTime = Number(readingTime);

    const cleanedChapters: StoryChapter[] = chapters
      .map((ch, idx) => ({
        id: ch.id || `chapter-${idx + 1}`,
        heading: ch.heading.trim(),
        paragraphs: ch.paragraphs.map((p) => p.trim()).filter(Boolean),
        ...(ch.highlight?.trim() ? { highlight: ch.highlight.trim() } : {}),
      }))
      .filter((ch) => ch.heading || ch.paragraphs.length > 0);

    const cleanedMilestones: StoryMilestone[] = milestones
      .map((m) => ({
        year: m.year.trim(),
        title: m.title.trim(),
        description: m.description.trim(),
      }))
      .filter((m) => m.title || m.description);

    const nextStory: TechStory = {
      ...(existingStory ?? {}),
      slug: resolvedSlug,
      name: trimmedName,
      year: Number.isFinite(parsedYear) ? parsedYear : 2024,
      category,
      status,
      origin: origin.trim() || "Independent",
      creators: creators
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      tagline: tagline.trim(),
      problemSolved: problemSolved.trim(),
      readingTimeMinutes:
        Number.isFinite(parsedReadingTime) && parsedReadingTime > 0
          ? parsedReadingTime
          : 6,
      ...(cleanedChapters.length > 0 ? { chapters: cleanedChapters } : {}),
      ...(cleanedMilestones.length > 0
        ? { milestones: cleanedMilestones }
        : {}),
    };

    const nextStories =
      mode === "edit" && existingStory
        ? stories.map((s) =>
            s.slug === existingStory.slug ? nextStory : s
          )
        : [nextStory, ...stories];

    setStories(nextStories);
    saveAdminStories(nextStories);
    router.push("/admin/stories");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            {mode === "create" ? "Create Tech Story" : `Edit: ${existingStory?.name}`}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Author story overview, structured chapters, and historical
            milestones.
          </p>
        </div>

        <Button asChild type="button" variant="outline" size="sm">
          <Link href="/admin/stories">
            <ArrowLeft className="h-4 w-4" />
            <span>All Stories</span>
          </Link>
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left Main Content */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Core Narrative</CardTitle>
              <CardDescription>
                Headline, summary tagline, and the core engineering problem it
                solved.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Story Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Docker, Kubernetes, React"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Tagline
                </label>
                <Input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="One-line hook summarizing why this technology mattered"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Problem Solved
                </label>
                <Textarea
                  value={problemSolved}
                  onChange={(e) => setProblemSolved(e.target.value)}
                  rows={3}
                  placeholder="What bottleneck or pain point existed before this was created?"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Chapters Builder */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Story Chapters ({chapters.length})
                  </CardTitle>
                  <CardDescription>
                    Structured chapters rendered in the Story Reader.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addChapter}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Chapter</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {chapters.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                  No chapters yet. Click <strong>Add Chapter</strong> to write
                  the full story.
                </p>
              ) : (
                chapters.map((chapter, idx) => (
                  <Card key={chapter.id} padding="compact" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="soft">Chapter {idx + 1}</Badge>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={idx === 0}
                          onClick={() => moveChapter(idx, "up")}
                          aria-label="Move chapter up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={idx === chapters.length - 1}
                          onClick={() => moveChapter(idx, "down")}
                          aria-label="Move chapter down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() =>
                            setChapters((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label="Delete chapter"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    <Input
                      value={chapter.heading}
                      onChange={(e) =>
                        updateChapter(idx, { heading: e.target.value })
                      }
                      placeholder="Chapter heading..."
                    />

                    <div className="space-y-1">
                      <Textarea
                        value={chapter.paragraphs.join("\n\n")}
                        onChange={(e) =>
                          updateChapter(idx, {
                            paragraphs: e.target.value.split(/\n{2,}/),
                          })
                        }
                        rows={5}
                        placeholder="Write chapter paragraphs (separate paragraphs with a blank line)..."
                      />
                    </div>

                    <Input
                      value={chapter.highlight ?? ""}
                      onChange={(e) =>
                        updateChapter(idx, { highlight: e.target.value })
                      }
                      placeholder="Optional callout / key quote..."
                    />
                  </Card>
                ))
              )}
            </CardContent>
          </Card>

          {/* Milestones Builder */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Timeline Milestones ({milestones.length})
                  </CardTitle>
                  <CardDescription>
                    Key release years and turning points.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMilestone}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Milestone</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {milestones.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                  No timeline milestones added yet.
                </p>
              ) : (
                milestones.map((m, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[90px_1fr_auto]"
                  >
                    <Input
                      value={m.year}
                      onChange={(e) =>
                        updateMilestone(idx, { year: e.target.value })
                      }
                      placeholder="Year"
                    />
                    <div className="space-y-2">
                      <Input
                        value={m.title}
                        onChange={(e) =>
                          updateMilestone(idx, { title: e.target.value })
                        }
                        placeholder="Milestone title"
                      />
                      <Input
                        value={m.description}
                        onChange={(e) =>
                          updateMilestone(idx, { description: e.target.value })
                        }
                        placeholder="Short description"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setMilestones((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove milestone"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Metadata Rail */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Publishing &amp; Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Slug</label>
                <Input
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="story-slug"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Status</label>
                <Select
                  value={status}
                  onValueChange={(val) => setStatus(val as StoryStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="coming-soon">Coming soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Category</label>
                <Select
                  value={category}
                  onValueChange={(val) => setCategory(val as StoryCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STORY_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Year</label>
                  <Input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    min={1950}
                    max={2100}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Read (min)</label>
                  <Input
                    type="number"
                    value={readingTime}
                    onChange={(e) => setReadingTime(e.target.value)}
                    min={1}
                    max={60}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Origin / Company</label>
                <Input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Meta, Google, CERN"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">
                  Creators (comma-separated)
                </label>
                <Input
                  value={creators}
                  onChange={(e) => setCreators(e.target.value)}
                  placeholder="e.g. Jordan Walke"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2.5 pt-5">
              <Button type="submit" className="w-full">
                <Save className="h-4 w-4" />
                <span>
                  {mode === "create" ? "Create Story" : "Save Changes"}
                </span>
              </Button>
              <Button asChild type="button" variant="ghost" className="w-full">
                <Link href="/admin/stories">Cancel</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
