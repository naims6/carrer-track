"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSyncedStories } from "@/features/admin/lib/content-store";
import { StoriesHeader } from "@/features/stories/components/StoriesHeader";
import { StoryCard } from "@/features/stories/components/StoryCard";
import { STORY_CATEGORIES } from "@/features/stories/data/seed";
import type { StoryCategory } from "@/features/stories/data/types";

type CategoryFilter = "All" | StoryCategory;

export function StoriesHub() {
  const syncedStories = useSyncedStories();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");

  const filteredStories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return syncedStories.filter((story) => {
      if (categoryFilter !== "All" && story.category !== categoryFilter) {
        return false;
      }
      if (!query) return true;

      return (
        story.name.toLowerCase().includes(query) ||
        story.creators.some((c) => c.toLowerCase().includes(query)) ||
        String(story.year).includes(query)
      );
    });
  }, [syncedStories, categoryFilter, searchQuery]);

  const hasFilters = Boolean(searchQuery.trim()) || categoryFilter !== "All";

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-background text-foreground">
      <div className="flex min-h-dvh flex-col">
        <StoriesHeader maxWidthClass="max-w-7xl" />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
              Story Behind Tech
            </h1>

            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tech, creator, or year..."
                className="pl-9 pr-8"
                aria-label="Search technologies"
              />
              {searchQuery && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mb-7 flex flex-wrap items-center gap-1.5">
            {(["All", ...STORY_CATEGORIES] as CategoryFilter[]).map(
              (category) => {
                const active = categoryFilter === category;
                return (
                  <Button
                    key={category}
                    type="button"
                    size="xs"
                    variant={active ? "default" : "outline"}
                    onClick={() => setCategoryFilter(category)}
                    className="rounded-full"
                  >
                    {category}
                  </Button>
                );
              }
            )}
          </div>

          {/* Grid */}
          {filteredStories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-card/70 px-6 py-12 text-center backdrop-blur-md dark:border-border/70 dark:bg-card/65">
              <p className="font-serif text-base font-semibold text-foreground">
                No matching technologies found
              </p>
              {hasFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 cursor-pointer"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("All");
                  }}
                >
                  Reset filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredStories.map((story) => (
                <StoryCard key={story.slug} story={story} />
              ))}
            </div>
          )}
        </main>

        <Footer maxWidthClass="max-w-7xl" />
      </div>
    </div>
  );
}
