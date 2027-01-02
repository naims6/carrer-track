"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSyncedTopics } from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useReadProgress } from "@/features/interview-prep/context/ReadProgressContext";
import {
  Breadcrumb,
  BreadcrumbItem,
} from "@/features/interview-prep/components/Breadcrumb";
import { ReadCheckButton } from "@/features/interview-prep/components/ReadCheckButton";
import { QuestionMinimap } from "@/features/interview-prep/components/QuestionMinimap";
import {
  QuestionItem,
  stripQuestionPrefix,
} from "@/features/interview-prep/data";
import { cn } from "@/lib/utils";

const MINIMAP_STORAGE_KEY = "interview-qna-minimap-collapsed";
const minimapListeners = new Set<() => void>();

function subscribeMinimapCollapsed(callback: () => void) {
  minimapListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === MINIMAP_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    minimapListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getMinimapCollapsedSnapshot() {
  try {
    return window.localStorage.getItem(MINIMAP_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getMinimapCollapsedServerSnapshot() {
  return false;
}

interface TechQnAPageProps {
  title: string;
  breadcrumbLabel: string;
  description: string;
  questions: QuestionItem[];
  parents?: BreadcrumbItem[];
  startNumber?: number;
  topicSlug?: string;
  sectionSlug?: string;
}

export function TechQnAPage({
  title,
  breadcrumbLabel,
  description,
  questions: initialQuestions,
  parents,
  startNumber = 1,
  topicSlug,
  sectionSlug,
}: TechQnAPageProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { isRead, toggleRead } = useReadProgress();
  const syncedTopics = useSyncedTopics();

  const questions = (() => {
    if (!topicSlug) return initialQuestions;
    const topic = syncedTopics.find((t) => t.slug === topicSlug);
    if (!topic) return initialQuestions;
    if (sectionSlug && topic.sections) {
      const sec = topic.sections.find((s) => s.slug === sectionSlug);
      return sec?.questions ?? initialQuestions;
    }
    return topic.questions ?? initialQuestions;
  })();
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(questions.map((q) => q.id))
  );
  const [activeId, setActiveId] = useState<string | null>(
    () => questions[0]?.id ?? null
  );
  const minimapCollapsed = useSyncExternalStore(
    subscribeMinimapCollapsed,
    getMinimapCollapsedSnapshot,
    getMinimapCollapsedServerSnapshot
  );

  const toggleMinimap = () => {
    try {
      window.localStorage.setItem(
        MINIMAP_STORAGE_KEY,
        String(!minimapCollapsed)
      );
    } catch {
      // Ignore storage access errors
    }
    minimapListeners.forEach((listener) => listener());
  };

  useEffect(() => {
    if (questions.length === 0) return;

    const elements = questions
      .map((q) => document.getElementById(q.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const visibleIds = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        }

        if (visibleIds.size > 0) {
          const firstVisible = questions.find((q) => visibleIds.has(q.id));
          if (firstVisible) {
            setActiveId(firstVisible.id);
          }
        }
      },
      {
        rootMargin: "-84px 0px -60% 0px",
        threshold: 0,
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [questions]);

  useEffect(() => {
    const openFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      const match = questions.find((q) => q.id === hash);
      if (!match) return;

      setOpenIds((prev) => {
        if (prev.has(match.id)) return prev;
        const next = new Set(prev);
        next.add(match.id);
        return next;
      });

      const el = document.getElementById(match.id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, [questions]);

  const allOpen =
    questions.length > 0 && questions.every((q) => openIds.has(q.id));

  const toggleQuestion = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(questions.map((q) => q.id)));
    }
  };

  const handleJumpToQuestion = (id: string) => {
    setOpenIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleMinimapSelect = (id: string) => {
    handleJumpToQuestion(id);
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  const readCount = isAuthenticated
    ? questions.filter((q) => isRead(q.id)).length
    : 0;

  const handleToggleRead = (id: string) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    toggleRead(id);
  };

  return (
    <div
      data-qna-layout
      className="flex w-full items-start justify-between gap-8 xl:gap-10"
    >
      <article className="min-w-0 flex-1">
      <Breadcrumb
        currentLabel={breadcrumbLabel}
        parents={parents}
        rightText={
          isAuthenticated
            ? `${readCount}/${questions.length} Read`
            : `${questions.length} ${
                questions.length === 1 ? "Question" : "Questions"
              }`
        }
      />

      <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground mb-4">
        {title}
      </h1>

      <p className="text-[16px] leading-[1.65] text-muted-foreground mb-8">
        {description}
      </p>

      {questions.length > 1 && (
        <div className="mb-3 flex justify-end">
          <Button
            type="button"
            variant="link"
            size="xs"
            onClick={toggleAll}
            className="h-auto p-0 text-xs font-medium text-primary hover:text-primary-hover cursor-pointer"
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card divide-y divide-border overflow-hidden">
        {questions.map((item, index) => {
          const isOpen = openIds.has(item.id);
          const questionRead = isAuthenticated && isRead(item.id);

          return (
            <section
              key={item.id}
              id={item.id}
              className={cn(
                "scroll-mt-20 transition-colors",
                isOpen && "bg-card"
              )}
            >
              <div className="flex items-start justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-5 sm:py-4">
                <Button
                  type="button"
                  variant="unstyled"
                  onClick={() => toggleQuestion(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`answer-${item.id}`}
                  className="group flex h-auto min-w-0 flex-1 items-start justify-between gap-2 whitespace-normal text-left sm:gap-3"
                >
                  <div className="flex items-start gap-2 min-w-0 sm:gap-3">
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold sm:mt-1 sm:px-2 sm:text-xs",
                        questionRead
                          ? "bg-success/15 text-success"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      Q{startNumber + index}
                    </span>
                    <h2 className="font-serif text-[16px] sm:text-[19px] font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                      {stripQuestionPrefix(item.question)}
                    </h2>
                  </div>
                  <ChevronDown
                    className={cn(
                      "mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 sm:mt-1.5",
                      isOpen ? "rotate-180 text-primary" : "rotate-0"
                    )}
                    aria-hidden="true"
                  />
                </Button>
                <ReadCheckButton
                  read={questionRead}
                  onToggle={() => handleToggleRead(item.id)}
                  className="mt-0.5 hidden sm:inline-flex"
                />
              </div>

              {isOpen && (
                <div
                  id={`answer-${item.id}`}
                  className="border-t border-border/70 px-3 py-4 sm:px-5 sm:py-5"
                >
                  {item.blocks.map((block, idx) => {
                    if (block.type === "paragraph") {
                      return (
                        <p
                          key={idx}
                          className="text-[15px] sm:text-[16px] leading-[1.65] sm:leading-[1.7] text-foreground/90 mb-3.5 last:mb-0"
                        >
                          {block.text}
                        </p>
                      );
                    }

                    if (block.type === "bullets") {
                      return (
                        <ul
                          key={idx}
                          className="list-disc pl-5 sm:pl-6 space-y-2 text-[15px] sm:text-[16px] leading-[1.65] sm:leading-[1.7] text-foreground/90 my-3.5 last:mb-0"
                        >
                          {block.items.map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                        </ul>
                      );
                    }

                    return (
                      <pre
                        key={idx}
                        className="bg-code-bg border border-border rounded-lg p-3 sm:p-4 text-[13px] sm:text-[13.5px] leading-[1.55] font-mono text-code-foreground overflow-x-auto my-4 last:mb-0"
                      >
                        <code>{block.code}</code>
                      </pre>
                    );
                  })}

                  <div className="mt-5 flex items-center justify-end border-t border-border/50 pt-3.5 sm:hidden">
                    <Button
                      type="button"
                      variant={questionRead ? "success" : "outline"}
                      size="xs"
                      onClick={() => handleToggleRead(item.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {questionRead ? "Marked as read" : "Mark as read"}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>

    <QuestionMinimap
      questions={questions}
      startNumber={startNumber}
      activeId={activeId}
      isRead={isRead}
      isAuthenticated={isAuthenticated}
      onSelectQuestion={handleMinimapSelect}
      isCollapsed={minimapCollapsed}
      onToggleCollapse={toggleMinimap}
    />
  </div>
  );
}
