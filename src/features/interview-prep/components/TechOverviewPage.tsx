"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSyncedTracks } from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useReadProgress } from "@/features/interview-prep/context/ReadProgressContext";
import { Breadcrumb } from "@/features/interview-prep/components/Breadcrumb";
import { ReadCheckButton } from "@/features/interview-prep/components/ReadCheckButton";
import {
  getSectionQuestionOffset,
  getTopicQuestionCount,
  getTrackById,
  stripQuestionPrefix,
  TechTopic,
} from "@/features/interview-prep/data";
import { cn } from "@/lib/utils";

interface TechOverviewPageProps {
  topic: TechTopic;
}

export function TechOverviewPage({ topic }: TechOverviewPageProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { isRead, toggleRead } = useReadProgress();
  const syncedTracks = useSyncedTracks();
  const track = getTrackById(topic.track, syncedTracks);
  const sections = topic.sections ?? [];
  const totalQuestions = getTopicQuestionCount(topic);
  const totalRead = isAuthenticated
    ? sections.reduce(
        (sum, s) => sum + s.questions.filter((q) => isRead(q.id)).length,
        0
      )
    : 0;

  const handleToggleRead = (id: string) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    toggleRead(id);
  };

  const [openSlugs, setOpenSlugs] = useState<Set<string>>(() =>
    sections[0] ? new Set([sections[0].slug]) : new Set()
  );

  const allOpen =
    sections.length > 0 && sections.every((s) => openSlugs.has(s.slug));

  const toggleSection = (slug: string) => {
    setOpenSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenSlugs(new Set());
    } else {
      setOpenSlugs(new Set(sections.map((s) => s.slug)));
    }
  };

  return (
    <article>
      <Breadcrumb
        currentLabel={topic.name}
        parents={[{ label: track.label, href: `/${track.id}` }]}
        rightText={
          isAuthenticated
            ? `${totalRead}/${totalQuestions} Read`
            : `${totalQuestions} ${
                totalQuestions === 1 ? "Question" : "Questions"
              }`
        }
      />

      <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground mb-4">
        {topic.name} Interview Q&amp;A
      </h1>

      <p className="text-[16px] leading-[1.65] text-muted-foreground mb-8">
        {topic.description}
      </p>

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-[22px] font-bold text-foreground">
          Sections
        </h2>
        {sections.length > 1 && (
          <Button
            type="button"
            variant="link"
            size="xs"
            onClick={toggleAll}
            className="h-auto p-0 text-xs font-medium text-primary hover:text-primary-hover cursor-pointer"
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {sections.map((section, idx) => {
          const isOpen = openSlugs.has(section.slug);
          const sectionHref = `/${track.id}/${topic.slug}/${section.slug}`;
          const questionOffset = getSectionQuestionOffset(topic, section.slug);
          const sectionReadCount = isAuthenticated
            ? section.questions.filter((q) => isRead(q.id)).length
            : 0;

          return (
            <section
              key={section.slug}
              className="rounded-lg border border-border bg-card overflow-hidden transition-colors"
            >
              <div className="flex items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
                <Button
                  type="button"
                  variant="unstyled"
                  onClick={() => toggleSection(section.slug)}
                  aria-expanded={isOpen}
                  aria-controls={`section-panel-${section.slug}`}
                  className="group flex h-auto min-w-0 flex-1 items-center justify-start gap-2 whitespace-normal text-left sm:gap-2.5"
                >
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                      isOpen ? "rotate-0 text-primary" : "-rotate-90"
                    )}
                    aria-hidden="true"
                  />
                  <h3 className="font-serif text-[16px] sm:text-[18px] font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    Section {idx + 1}: {section.name}
                  </h3>
                  <Badge variant="secondary" className="shrink-0">
                    {isAuthenticated
                      ? `${sectionReadCount}/${section.questions.length}`
                      : `${section.questions.length} ${
                          section.questions.length === 1
                            ? "question"
                            : "questions"
                        }`}
                  </Badge>
                </Button>

                <Link
                  href={sectionHref}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover hover:underline"
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {isOpen && (
                <div
                  id={`section-panel-${section.slug}`}
                  className="border-t border-border/70 bg-background/40 px-3 py-3 sm:px-5 sm:py-3.5"
                >
                  <ol className="space-y-2 text-[14px] sm:text-[15px] leading-[1.55]">
                    {section.questions.map((item, qIdx) => {
                      const questionRead = isAuthenticated && isRead(item.id);

                      return (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-3"
                        >
                          <Link
                            href={`${sectionHref}#${item.id}`}
                            className="group inline-flex min-w-0 items-start gap-2.5 text-foreground/90 hover:text-primary"
                          >
                            <span
                              className={cn(
                                "mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold",
                                questionRead
                                  ? "bg-success/15 text-success"
                                  : "bg-primary/10 text-primary"
                              )}
                            >
                              Q{questionOffset + qIdx + 1}
                            </span>
                            <span
                              className={cn(
                                "group-hover:underline",
                                questionRead && "text-muted-foreground"
                              )}
                            >
                              {stripQuestionPrefix(item.question)}
                            </span>
                          </Link>
                          <ReadCheckButton
                            read={questionRead}
                            onToggle={() => handleToggleRead(item.id)}
                            className="mt-0.5"
                          />
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}
