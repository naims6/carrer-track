"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useSyncedStories } from "@/features/admin/lib/content-store";
import { StoriesHeader } from "@/features/stories/components/StoriesHeader";
import type { TechStory } from "@/features/stories/data/types";

interface StoryReaderProps {
  story: TechStory;
}

export function StoryReader({ story: initialStory }: StoryReaderProps) {
  const syncedStories = useSyncedStories();
  const story =
    syncedStories.find((s) => s.slug === initialStory.slug) ?? initialStory;
  const isPublished = story.status === "published";

  const publishedStories = syncedStories.filter(
    (s) => s.status === "published"
  );
  const currentIndex = publishedStories.findIndex((s) => s.slug === story.slug);
  const prevStory = currentIndex > 0 ? publishedStories[currentIndex - 1] : null;
  const nextStory =
    currentIndex >= 0 && currentIndex < publishedStories.length - 1
      ? publishedStories[currentIndex + 1]
      : null;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <StoriesHeader maxWidthClass="max-w-7xl" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto w-full max-w-4xl">
        {!isPublished ? (
          <section className="rounded-lg border border-border bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                {story.year}
              </span>
              <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                Coming soon
              </span>
            </div>

            <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {story.name}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Story is coming soon.
            </p>

            <div className="mt-7">
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link href="/stories">
                  <ArrowLeft className="size-3.5" />
                  Back to all technologies
                </Link>
              </Button>
            </div>
          </section>
        ) : (
          <>
            {/* Story Header */}
            <header className="border-b border-border pb-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  The Story Behind {story.name}
                </h1>

                <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded bg-muted px-2 py-0.5 font-mono font-semibold text-foreground">
                    {story.year}
                  </span>
                  <span>·</span>
                  <span>{story.creators.join(", ")}</span>
                </div>
              </div>
            </header>

            {/* Narrative Chapters */}
            <article className="mt-8 space-y-9">
              {story.chapters?.map((chapter) => (
                <section key={chapter.id}>
                  <h2 className="font-serif text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {chapter.heading}
                  </h2>

                  <div className="mt-3 space-y-4">
                    {chapter.paragraphs.map((paragraph, idx) => (
                      <p
                        key={idx}
                        className="text-[15.5px] leading-[1.75] text-foreground/90"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {chapter.highlight && (
                    <blockquote className="mt-5 rounded-r-md border-l-2 border-primary bg-card px-4 py-3 text-sm leading-relaxed font-medium text-foreground">
                      <span className="mb-1 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
                        <Sparkles className="size-3" />
                        Notable Fact
                      </span>
                      {chapter.highlight}
                    </blockquote>
                  )}
                </section>
              ))}
            </article>

            {/* Key Milestones */}
            {story.milestones && story.milestones.length > 0 && (
              <section className="mt-10 rounded-lg border border-border bg-card p-5 sm:p-6">
                <h2 className="mb-5 font-serif text-lg font-bold text-foreground">
                  Key Milestones
                </h2>

                <div className="relative space-y-5 pl-6">
                  <div
                    className="absolute top-1.5 bottom-1.5 left-2 w-px bg-border"
                    aria-hidden="true"
                  />
                  {story.milestones.map((milestone) => (
                    <div key={milestone.year} className="relative">
                      <span
                        className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {milestone.year}
                        </span>
                        <h3 className="text-sm font-semibold text-foreground">
                          {milestone.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {milestone.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Practice Cross-link */}
            {story.relatedPracticeHref && (
              <section className="mt-10 flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Ready to test your knowledge of {story.name}?
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Continue to the interactive interview Q&amp;A deck.
                  </p>
                </div>

                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link href={story.relatedPracticeHref}>
                    <BookOpen className="size-3.5" />
                    <span>
                      {story.relatedPracticeLabel ?? "Practice Q&A"}
                    </span>
                  </Link>
                </Button>
              </section>
            )}

            {/* Prev / Next Navigation */}
            {(prevStory || nextStory) && (
              <nav
                aria-label="Story navigation"
                className="mt-10 flex items-center justify-between gap-2 border-t border-border pt-6"
              >
                {prevStory ? (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="gap-1.5 bg-card"
                  >
                    <Link href={`/stories/${prevStory.slug}`}>
                      <ArrowLeft className="size-3.5" />
                      <span>{prevStory.name}</span>
                    </Link>
                  </Button>
                ) : (
                  <div />
                )}

                {nextStory && (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="gap-1.5 bg-card"
                  >
                    <Link href={`/stories/${nextStory.slug}`}>
                      <span>{nextStory.name}</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </nav>
            )}
          </>
        )}
        </div>
      </main>

      <Footer maxWidthClass="max-w-7xl" />
    </div>
  );
}
