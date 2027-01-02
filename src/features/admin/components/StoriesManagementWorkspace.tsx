"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  resetAdminStories,
  saveAdminStories,
} from "@/features/admin/lib/content-store";
import { STORY_CATEGORIES } from "@/features/stories/data/seed";
import type {
  StoryCategory,
  StoryStatus,
  TechStory,
} from "@/features/stories/data/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function StoriesManagementWorkspace() {
  const [stories, setStories] = useState<TechStory[]>(() => getAdminStories());
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Form dialog state
  const [formOpen, setFormOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<TechStory | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [year, setYear] = useState("2024");
  const [category, setCategory] = useState<StoryCategory>(STORY_CATEGORIES[0]);
  const [status, setStatus] = useState<StoryStatus>("published");
  const [origin, setOrigin] = useState("");
  const [creators, setCreators] = useState("");
  const [tagline, setTagline] = useState("");
  const [problemSolved, setProblemSolved] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation
  const [deletingStory, setDeletingStory] = useState<TechStory | null>(null);

  const filteredStories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((story) => {
      if (categoryFilter !== "all" && story.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && story.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        story.name.toLowerCase().includes(q) ||
        story.tagline.toLowerCase().includes(q) ||
        story.origin.toLowerCase().includes(q)
      );
    });
  }, [stories, query, categoryFilter, statusFilter]);

  const updateStories = (next: TechStory[]) => {
    setStories(next);
    saveAdminStories(next);
  };

  const handleOpenCreate = () => {
    setEditingStory(null);
    setName("");
    setSlug("");
    setYear("2024");
    setCategory(STORY_CATEGORIES[0]);
    setStatus("published");
    setOrigin("");
    setCreators("");
    setTagline("");
    setProblemSolved("");
    setFormError(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (story: TechStory) => {
    setEditingStory(story);
    setName(story.name);
    setSlug(story.slug);
    setYear(String(story.year));
    setCategory(story.category);
    setStatus(story.status);
    setOrigin(story.origin);
    setCreators(story.creators.join(", "));
    setTagline(story.tagline);
    setProblemSolved(story.problemSolved);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmitStory = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const resolvedSlug = slugify(slug || trimmedName);
    if (!trimmedName || !resolvedSlug) {
      setFormError("Story name and slug are required.");
      return;
    }

    const duplicateSlug = stories.some(
      (s) => s.slug === resolvedSlug && s.slug !== editingStory?.slug
    );
    if (duplicateSlug) {
      setFormError("A story with this slug already exists.");
      return;
    }

    const parsedCreators = creators
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    const parsedYear = Number(year) || new Date().getFullYear();

    if (editingStory) {
      const next = stories.map((s) =>
        s.slug === editingStory.slug
          ? {
              ...s,
              name: trimmedName,
              slug: resolvedSlug,
              year: parsedYear,
              category,
              status,
              origin: origin.trim() || "Unknown",
              creators: parsedCreators.length > 0 ? parsedCreators : ["Community"],
              tagline: tagline.trim(),
              problemSolved: problemSolved.trim(),
            }
          : s
      );
      updateStories(next);
      setFormOpen(false);
      return;
    }

    const newStory: TechStory = {
      slug: resolvedSlug,
      name: trimmedName,
      year: parsedYear,
      category,
      status,
      origin: origin.trim() || "Open Source",
      creators: parsedCreators.length > 0 ? parsedCreators : ["Community"],
      tagline: tagline.trim() || "Engineering origin story.",
      problemSolved: problemSolved.trim() || "Solved a core engineering problem.",
      readingTimeMinutes: 4,
    };

    updateStories([newStory, ...stories]);
    setFormOpen(false);
  };

  const handleToggleStatus = (story: TechStory) => {
    const nextStatus: StoryStatus =
      story.status === "published" ? "coming-soon" : "published";
    updateStories(
      stories.map((s) =>
        s.slug === story.slug ? { ...s, status: nextStatus } : s
      )
    );
  };

  const handleConfirmDelete = () => {
    if (!deletingStory) return;
    updateStories(stories.filter((s) => s.slug !== deletingStory.slug));
    setDeletingStory(null);
  };

  const handleReset = () => {
    setStories(resetAdminStories());
    setCategoryFilter("all");
    setStatusFilter("all");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Stories Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, publish, and organize engineering origin stories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/stories">
              <ExternalLink className="h-4 w-4" />
              <span>Preview Stories</span>
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset Seed</span>
          </Button>
          <Button type="button" variant="default" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            <span>Add Story</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="compact">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search stories by name, tagline, or origin..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              aria-label="Search stories"
            />
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter by category"
              >
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {STORY_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                className="w-full sm:w-36"
                aria-label="Filter by status"
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="coming-soon">Coming soon</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stories Table */}
      <Card padding="none">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="text-base">Stories Catalog</CardTitle>
          <CardDescription>
            Showing {filteredStories.length} of {stories.length} stories
          </CardDescription>
        </CardHeader>

        {filteredStories.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No matching stories</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search or category/status filters.
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Story</th>
                  <th className="hidden px-4 py-3 md:table-cell">Category</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Year</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStories.map((story) => {
                  const isPublished = story.status === "published";
                  return (
                    <tr
                      key={story.slug}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="max-w-md px-4 py-3">
                        <p className="font-medium text-foreground">
                          {story.name}
                        </p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          /{story.slug} · {story.tagline}
                        </p>
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <Badge variant="secondary">{story.category}</Badge>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">
                        {story.year}
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => handleToggleStatus(story)}
                          title="Click to toggle status"
                        >
                          <Badge variant={isPublished ? "success" : "outline"}>
                            {isPublished ? "Published" : "Coming soon"}
                          </Badge>
                        </Button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            asChild
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Preview ${story.name}`}
                          >
                            <Link href={`/stories/${story.slug}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${story.name}`}
                            onClick={() => handleOpenEdit(story)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${story.name}`}
                            onClick={() => setDeletingStory(story)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Story Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingStory ? "Edit Story" : "Add Story"}
            </DialogTitle>
            <DialogDescription>
              Manage metadata and summary for this engineering story.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitStory} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {formError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="story-name"
                  className="block text-xs font-medium"
                >
                  Name
                </label>
                <Input
                  id="story-name"
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!editingStory) setSlug(slugify(val));
                  }}
                  placeholder="e.g. Kubernetes"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="story-slug"
                  className="block text-xs font-medium"
                >
                  Slug
                </label>
                <Input
                  id="story-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="kubernetes"
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium">Category</span>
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

              <div className="space-y-1.5">
                <span className="block text-xs font-medium">Status</span>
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
                <label
                  htmlFor="story-year"
                  className="block text-xs font-medium"
                >
                  Year
                </label>
                <Input
                  id="story-year"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="story-origin"
                  className="block text-xs font-medium"
                >
                  Origin
                </label>
                <Input
                  id="story-origin"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="CERN, Geneva"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="story-creators"
                  className="block text-xs font-medium"
                >
                  Creators (comma-separated)
                </label>
                <Input
                  id="story-creators"
                  value={creators}
                  onChange={(e) => setCreators(e.target.value)}
                  placeholder="Tim Berners-Lee"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="story-tagline"
                className="block text-xs font-medium"
              >
                Tagline
              </label>
              <Input
                id="story-tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-sentence hook..."
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="story-problem"
                className="block text-xs font-medium"
              >
                Problem solved
              </label>
              <Textarea
                id="story-problem"
                rows={2}
                value={problemSolved}
                onChange={(e) => setProblemSolved(e.target.value)}
                placeholder="What engineering bottleneck it solved..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="default">
                {editingStory ? "Save Changes" : "Add Story"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Story Dialog */}
      <Dialog
        open={Boolean(deletingStory)}
        onOpenChange={(open) => {
          if (!open) setDeletingStory(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete story?</DialogTitle>
            <DialogDescription>
              This removes <strong>{deletingStory?.name}</strong> from the
              stories catalog.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingStory(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Delete Story
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
