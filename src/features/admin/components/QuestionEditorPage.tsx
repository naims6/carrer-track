"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus, Save } from "lucide-react";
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
import { AnswerBlocksEditor } from "@/features/admin/components/AnswerBlocksEditor";
import {
  getAdminTopics,
  saveAdminTopics,
} from "@/features/admin/lib/content-store";
import {
  CAREER_TRACKS,
  type AnswerBlock,
  type CareerTrackId,
  type QuestionItem,
  type TechTopic,
} from "@/features/interview-prep/data";

interface QuestionEditorPageProps {
  mode: "create" | "edit";
  initialTopicSlug?: string;
  initialQuestionId?: string;
}

function findQuestionLocation(
  topics: TechTopic[],
  topicSlug?: string,
  questionId?: string
): {
  topic?: TechTopic;
  sectionSlug?: string;
  item?: QuestionItem;
} {
  if (!topicSlug || !questionId) return {};
  const topic = topics.find((t) => t.slug === topicSlug);
  if (!topic) return {};

  if (topic.sections && topic.sections.length > 0) {
    for (const sec of topic.sections) {
      const found = sec.questions.find((q) => q.id === questionId);
      if (found) return { topic, sectionSlug: sec.slug, item: found };
    }
  } else if (topic.questions) {
    const found = topic.questions.find((q) => q.id === questionId);
    if (found) return { topic, item: found };
  }

  return { topic };
}

function sanitizeBlocks(blocks: AnswerBlock[]): AnswerBlock[] {
  const cleaned: AnswerBlock[] = [];
  for (const block of blocks) {
    if (block.type === "paragraph") {
      const text = block.text.trim();
      if (text) cleaned.push({ type: "paragraph", text });
    } else if (block.type === "bullets") {
      const items = block.items.map((i) => i.trim()).filter(Boolean);
      if (items.length > 0) cleaned.push({ type: "bullets", items });
    } else if (block.type === "code") {
      const code = block.code.replace(/\s+$/, "");
      if (code.trim()) cleaned.push({ type: "code", code });
    }
  }
  return cleaned;
}

export function QuestionEditorPage({
  mode,
  initialTopicSlug,
  initialQuestionId,
}: QuestionEditorPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [topics, setTopics] = useState<TechTopic[]>(() => getAdminTopics());

  const initialLocation = useMemo(
    () => findQuestionLocation(topics, initialTopicSlug, initialQuestionId),
    [topics, initialTopicSlug, initialQuestionId]
  );

  const paramTrack = searchParams.get("track") as CareerTrackId | null;
  const paramTopic = searchParams.get("topic");

  const defaultTopic =
    initialLocation.topic ??
    (paramTopic ? topics.find((t) => t.slug === paramTopic) : undefined) ??
    (paramTrack ? topics.find((t) => t.track === paramTrack) : undefined) ??
    topics[0];

  const [selectedTrackId, setSelectedTrackId] = useState<CareerTrackId>(
    defaultTopic?.track ?? CAREER_TRACKS[0].id
  );
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string>(
    defaultTopic?.slug ?? ""
  );
  const [selectedSectionSlug, setSelectedSectionSlug] = useState<string>(
    initialLocation.sectionSlug ?? defaultTopic?.sections?.[0]?.slug ?? ""
  );
  const [questionText, setQuestionText] = useState<string>(
    initialLocation.item?.question ?? ""
  );
  const [blocks, setBlocks] = useState<AnswerBlock[]>(
    initialLocation.item?.blocks ?? [{ type: "paragraph", text: "" }]
  );
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const trackTopics = useMemo(
    () => topics.filter((t) => t.track === selectedTrackId),
    [topics, selectedTrackId]
  );

  const selectedTopic = useMemo(
    () =>
      trackTopics.find((t) => t.slug === selectedTopicSlug) ??
      trackTopics[0] ??
      topics[0],
    [trackTopics, topics, selectedTopicSlug]
  );

  const availableSections = selectedTopic?.sections ?? [];

  const handleTrackChange = (trackId: CareerTrackId) => {
    setSelectedTrackId(trackId);
    const firstTopic = topics.find((t) => t.track === trackId);
    setSelectedTopicSlug(firstTopic?.slug ?? "");
    setSelectedSectionSlug(firstTopic?.sections?.[0]?.slug ?? "");
  };

  const handleTopicChange = (slug: string) => {
    setSelectedTopicSlug(slug);
    const nextTopic = topics.find((t) => t.slug === slug);
    setSelectedSectionSlug(nextTopic?.sections?.[0]?.slug ?? "");
  };

  if (mode === "edit" && !initialLocation.item) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Question not found</CardTitle>
          <CardDescription>
            This question may have been deleted or moved.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/admin/questions">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to All Questions</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const persistQuestion = (addAnother: boolean) => {
    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion) {
      setError("Question prompt is required.");
      return;
    }
    const cleanedBlocks = sanitizeBlocks(blocks);
    if (cleanedBlocks.length === 0) {
      setError("Add at least one non-empty answer block.");
      return;
    }
    if (!selectedTopic) {
      setError("Select a target topic.");
      return;
    }

    const questionItem: QuestionItem = {
      id:
        mode === "edit" && initialLocation.item
          ? initialLocation.item.id
          : `q-${Date.now()}`,
      question: trimmedQuestion,
      blocks: cleanedBlocks,
    };

    const nextTopics = topics.map((topic) => {
      let updated = topic;

      // Remove from old location when editing
      if (mode === "edit" && initialLocation.item) {
        if (updated.sections && updated.sections.length > 0) {
          updated = {
            ...updated,
            sections: updated.sections.map((sec) => ({
              ...sec,
              questions: sec.questions.filter(
                (q) => q.id !== initialLocation.item?.id
              ),
            })),
          };
        } else if (updated.questions) {
          updated = {
            ...updated,
            questions: updated.questions.filter(
              (q) => q.id !== initialLocation.item?.id
            ),
          };
        }
      }

      if (updated.slug !== selectedTopic.slug) return updated;

      if (updated.sections && updated.sections.length > 0) {
        const targetSec = selectedSectionSlug || updated.sections[0].slug;
        return {
          ...updated,
          sections: updated.sections.map((sec) =>
            sec.slug === targetSec
              ? { ...sec, questions: [...sec.questions, questionItem] }
              : sec
          ),
        };
      }

      return {
        ...updated,
        questions: [...(updated.questions ?? []), questionItem],
      };
    });

    setTopics(nextTopics);
    saveAdminTopics(nextTopics);
    setError(null);

    if (addAnother && mode === "create") {
      setQuestionText("");
      setBlocks([{ type: "paragraph", text: "" }]);
      setSavedNotice(`Saved "${trimmedQuestion}". Ready for the next question.`);
      return;
    }

    router.push("/admin/questions");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    persistQuestion(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            {mode === "create" ? "Add Interview Question" : "Edit Question"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build structured answers with paragraphs, bullet lists, code
            snippets, or Smart Paste from ChatGPT &amp; Google Docs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild type="button" variant="outline" size="sm">
            <Link href="/admin/questions">
              <ArrowLeft className="h-4 w-4" />
              <span>All Questions</span>
            </Link>
          </Button>
          {mode === "create" && (
            <Button asChild type="button" variant="outline" size="sm">
              <Link href="/admin/questions/bulk">
                <Plus className="h-4 w-4" />
                <span>Bulk Import</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm text-foreground">
          {savedNotice}
        </div>
      )}

      {/* Two-Column Editor Layout */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Main Content Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Question Prompt</CardTitle>
              <CardDescription>
                Write the exact interview question as learners will see it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                value={questionText}
                onChange={(e) => {
                  setQuestionText(e.target.value);
                  setError(null);
                  setSavedNotice(null);
                }}
                placeholder="e.g. How does React Fiber prioritize rendering updates?"
                required
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Structured Answer</CardTitle>
              <CardDescription>
                Compose blocks or use Smart Paste to convert ChatGPT / Google
                Docs content automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AnswerBlocksEditor blocks={blocks} onChange={setBlocks} />
            </CardContent>
          </Card>
        </div>

        {/* Right Metadata & Save Rail */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Placement</CardTitle>
              <CardDescription>
                Choose where this question appears.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Career Track
                </label>
                <Select
                  value={selectedTrackId}
                  onValueChange={(val) =>
                    handleTrackChange(val as CareerTrackId)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select track" />
                  </SelectTrigger>
                  <SelectContent>
                    {CAREER_TRACKS.map((track) => (
                      <SelectItem key={track.id} value={track.id}>
                        {track.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Topic
                </label>
                <Select
                  value={selectedTopic?.slug ?? ""}
                  onValueChange={handleTopicChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {trackTopics.map((t) => (
                      <SelectItem key={t.slug} value={t.slug}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {availableSections.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Section
                  </label>
                  <Select
                    value={selectedSectionSlug}
                    onValueChange={setSelectedSectionSlug}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select section" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSections.map((sec) => (
                        <SelectItem key={sec.slug} value={sec.slug}>
                          {sec.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2.5 pt-5">
              <Button type="submit" className="w-full">
                <Save className="h-4 w-4" />
                <span>
                  {mode === "create" ? "Save Question" : "Save Changes"}
                </span>
              </Button>

              {mode === "create" && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => persistQuestion(true)}
                >
                  <Plus className="h-4 w-4" />
                  <span>Save &amp; Add Another</span>
                </Button>
              )}

              <Button asChild type="button" variant="ghost" className="w-full">
                <Link href="/admin/questions">Cancel</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
