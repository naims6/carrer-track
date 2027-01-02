"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import {
  getAdminStories,
  saveAdminStories,
} from "@/features/admin/lib/content-store";
import { STORY_CATEGORIES } from "@/features/stories/data/seed";
import type { TechStory } from "@/features/stories/data/types";

export function StoriesManagementWorkspace() {
  const [stories, setStories] = useState<TechStory[]>(() => getAdminStories());
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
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

  const handleToggleStatus = (story: TechStory) => {
    const nextStatus =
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Tech Stories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage engineering history stories, chapters, timelines, and
            publishing status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/stories">
              <ExternalLink className="h-4 w-4" />
              <span>View Stories</span>
            </Link>
          </Button>
          <Button asChild variant="default" size="sm">
            <Link href="/admin/stories/new">
              <Plus className="h-4 w-4" />
              <span>Create Story</span>
            </Link>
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

      {/* Stories Card Grid */}
      {filteredStories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No matching stories</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search or category/status filters.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredStories.map((story) => {
            const isPublished = story.status === "published";
            return (
              <Card
                key={story.slug}
                padding="compact"
                className="flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{story.category}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {story.year}
                      </span>
                    </div>

                    <CardTitle className="font-serif text-lg leading-snug">
                      <Link
                        href={`/admin/stories/${encodeURIComponent(story.slug)}/edit`}
                        className="hover:underline"
                      >
                        {story.name}
                      </Link>
                    </CardTitle>

                    <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                      {story.tagline}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2 pt-0">
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        Origin:
                      </span>{" "}
                      {story.origin}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => handleToggleStatus(story)}
                        title="Click to toggle status"
                        className="px-0"
                      >
                        <Badge variant={isPublished ? "success" : "outline"}>
                          {isPublished ? "Published" : "Coming soon"}
                        </Badge>
                      </Button>
                      <span className="text-[11px] text-muted-foreground">
                        {story.chapters?.length ?? 0} chapters
                      </span>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/admin/stories/${encodeURIComponent(story.slug)}/edit`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>

                  <div className="flex items-center gap-1">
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
                      aria-label={`Delete ${story.name}`}
                      onClick={() => setDeletingStory(story)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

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
              admin stories store.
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
