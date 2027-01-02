"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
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
  getAdminTopics,
  resetAdminTopics,
  saveAdminTopics,
} from "@/features/admin/lib/content-store";
import {
  CAREER_TRACKS,
  type AnswerBlock,
  type CareerTrackId,
  type QuestionItem,
  type TechTopic,
} from "@/features/interview-prep/data";

interface FlatQuestionRow {
  topicSlug: string;
  topicName: string;
  track: CareerTrackId;
  sectionSlug?: string;
  sectionName?: string;
  item: QuestionItem;
}

function flattenTopics(topics: TechTopic[]): FlatQuestionRow[] {
  const rows: FlatQuestionRow[] = [];
  for (const topic of topics) {
    if (topic.sections && topic.sections.length > 0) {
      for (const section of topic.sections) {
        for (const item of section.questions) {
          rows.push({
            topicSlug: topic.slug,
            topicName: topic.name,
            track: topic.track,
            sectionSlug: section.slug,
            sectionName: section.name,
            item,
          });
        }
      }
    } else if (topic.questions) {
      for (const item of topic.questions) {
        rows.push({
          topicSlug: topic.slug,
          topicName: topic.name,
          track: topic.track,
          item,
        });
      }
    }
  }
  return rows;
}

function extractBlockFields(blocks: AnswerBlock[]): {
  paragraph: string;
  bullets: string;
  code: string;
} {
  const paragraphs: string[] = [];
  const bullets: string[] = [];
  const codes: string[] = [];

  for (const block of blocks) {
    if (block.type === "paragraph") paragraphs.push(block.text);
    if (block.type === "bullets") bullets.push(...block.items);
    if (block.type === "code") codes.push(block.code);
  }

  return {
    paragraph: paragraphs.join("\n\n"),
    bullets: bullets.join("\n"),
    code: codes.join("\n\n"),
  };
}

function buildAnswerBlocks(
  paragraph: string,
  bullets: string,
  code: string
): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  const trimmedParagraph = paragraph.trim();
  if (trimmedParagraph) {
    blocks.push({ type: "paragraph", text: trimmedParagraph });
  }

  const bulletItems = bullets
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (bulletItems.length > 0) {
    blocks.push({ type: "bullets", items: bulletItems });
  }

  const trimmedCode = code.trim();
  if (trimmedCode) {
    blocks.push({ type: "code", code: trimmedCode });
  }

  return blocks;
}

export function QuestionsManagementWorkspace() {
  const [topics, setTopics] = useState<TechTopic[]>(() => getAdminTopics());
  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");

  // Form dialog state
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<FlatQuestionRow | null>(null);
  const [targetTopicSlug, setTargetTopicSlug] = useState<string>(
    () => topics[0]?.slug ?? ""
  );
  const [targetSectionSlug, setTargetSectionSlug] = useState<string>(
    () => topics[0]?.sections?.[0]?.slug ?? ""
  );
  const [questionText, setQuestionText] = useState("");
  const [paragraphText, setParagraphText] = useState("");
  const [bulletsText, setBulletsText] = useState("");
  const [codeText, setCodeText] = useState("");

  // Delete confirmation
  const [deletingRow, setDeletingRow] = useState<FlatQuestionRow | null>(null);

  const allRows = useMemo(() => flattenTopics(topics), [topics]);

  const availableTopicsForFilter = useMemo(() => {
    if (trackFilter === "all") return topics;
    return topics.filter((t) => t.track === trackFilter);
  }, [topics, trackFilter]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRows.filter((row) => {
      if (trackFilter !== "all" && row.track !== trackFilter) return false;
      if (topicFilter !== "all" && row.topicSlug !== topicFilter) return false;
      if (!q) return true;
      return (
        row.item.question.toLowerCase().includes(q) ||
        row.topicName.toLowerCase().includes(q) ||
        (row.sectionName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allRows, query, trackFilter, topicFilter]);

  const selectedFormTopic = useMemo(
    () => topics.find((t) => t.slug === targetTopicSlug) ?? topics[0],
    [topics, targetTopicSlug]
  );

  const updateTopics = (next: TechTopic[]) => {
    setTopics(next);
    saveAdminTopics(next);
  };

  const handleOpenCreate = () => {
    const initialTopic =
      (topicFilter !== "all"
        ? topics.find((t) => t.slug === topicFilter)
        : undefined) ?? topics[0];
    setEditingRow(null);
    setTargetTopicSlug(initialTopic?.slug ?? "");
    setTargetSectionSlug(initialTopic?.sections?.[0]?.slug ?? "");
    setQuestionText("");
    setParagraphText("");
    setBulletsText("");
    setCodeText("");
    setFormOpen(true);
  };

  const handleOpenEdit = (row: FlatQuestionRow) => {
    const extracted = extractBlockFields(row.item.blocks);
    setEditingRow(row);
    setTargetTopicSlug(row.topicSlug);
    setTargetSectionSlug(row.sectionSlug ?? "");
    setQuestionText(row.item.question);
    setParagraphText(extracted.paragraph);
    setBulletsText(extracted.bullets);
    setCodeText(extracted.code);
    setFormOpen(true);
  };

  const handleSubmitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion) return;

    const blocks = buildAnswerBlocks(paragraphText, bulletsText, codeText);

    if (editingRow) {
      const nextTopics = topics.map((topic) => {
        if (topic.slug !== editingRow.topicSlug) return topic;

        if (topic.sections && editingRow.sectionSlug) {
          return {
            ...topic,
            sections: topic.sections.map((section) =>
              section.slug === editingRow.sectionSlug
                ? {
                    ...section,
                    questions: section.questions.map((q) =>
                      q.id === editingRow.item.id
                        ? { ...q, question: trimmedQuestion, blocks }
                        : q
                    ),
                  }
                : section
            ),
          };
        }

        return {
          ...topic,
          questions: (topic.questions ?? []).map((q) =>
            q.id === editingRow.item.id
              ? { ...q, question: trimmedQuestion, blocks }
              : q
          ),
        };
      });

      updateTopics(nextTopics);
      setFormOpen(false);
      return;
    }

    const newQuestion: QuestionItem = {
      id: `q-${Date.now()}`,
      question: trimmedQuestion,
      blocks,
    };

    const nextTopics = topics.map((topic) => {
      if (topic.slug !== targetTopicSlug) return topic;
      if (topic.sections && topic.sections.length > 0) {
        const sectionSlug = targetSectionSlug || topic.sections[0].slug;
        return {
          ...topic,
          sections: topic.sections.map((section) =>
            section.slug === sectionSlug
              ? { ...section, questions: [newQuestion, ...section.questions] }
              : section
          ),
        };
      }
      return {
        ...topic,
        questions: [newQuestion, ...(topic.questions ?? [])],
      };
    });

    updateTopics(nextTopics);
    setFormOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deletingRow) return;
    const nextTopics = topics.map((topic) => {
      if (topic.slug !== deletingRow.topicSlug) return topic;
      if (topic.sections && deletingRow.sectionSlug) {
        return {
          ...topic,
          sections: topic.sections.map((section) =>
            section.slug === deletingRow.sectionSlug
              ? {
                  ...section,
                  questions: section.questions.filter(
                    (q) => q.id !== deletingRow.item.id
                  ),
                }
              : section
          ),
        };
      }
      return {
        ...topic,
        questions: (topic.questions ?? []).filter(
          (q) => q.id !== deletingRow.item.id
        ),
      };
    });

    updateTopics(nextTopics);
    setDeletingRow(null);
  };

  const handleReset = () => {
    setTopics(resetAdminTopics());
    setTrackFilter("all");
    setTopicFilter("all");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Interview Questions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage Q&amp;A items, answer blocks, and code examples across tracks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/interview-questions">
              <ExternalLink className="h-4 w-4" />
              <span>Preview Q&amp;A</span>
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset Seed</span>
          </Button>
          <Button type="button" variant="default" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            <span>Add Question</span>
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
              placeholder="Search questions, topics, or sections..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              aria-label="Search interview questions"
            />
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <Select
              value={trackFilter}
              onValueChange={(val) => {
                setTrackFilter(val);
                setTopicFilter("all");
              }}
            >
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by track">
                <SelectValue placeholder="All tracks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tracks</SelectItem>
                {CAREER_TRACKS.map((track) => (
                  <SelectItem key={track.id} value={track.id}>
                    {track.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={topicFilter} onValueChange={setTopicFilter}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by topic">
                <SelectValue placeholder="All topics" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All topics</SelectItem>
                {availableTopicsForFilter.map((topic) => (
                  <SelectItem key={topic.slug} value={topic.slug}>
                    {topic.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Questions Table */}
      <Card padding="none">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="text-base">Question Bank</CardTitle>
          <CardDescription>
            Showing {filteredRows.length} of {allRows.length} questions
          </CardDescription>
        </CardHeader>

        {filteredRows.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No matching questions</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search or track/topic filters.
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">Question</th>
                  <th className="px-4 py-3">Track</th>
                  <th className="hidden px-4 py-3 md:table-cell">Topic / Section</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Blocks</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.map((row) => (
                  <tr
                    key={`${row.topicSlug}-${row.sectionSlug ?? "root"}-${row.item.id}`}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="max-w-md px-4 py-3">
                      <p className="line-clamp-2 font-medium text-foreground">
                        {row.item.question}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="soft">{row.track}</Badge>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                      <span className="font-medium text-foreground">
                        {row.topicName}
                      </span>
                      {row.sectionName ? ` · ${row.sectionName}` : ""}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                      {row.item.blocks.length}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${row.item.question}`}
                          onClick={() => handleOpenEdit(row)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${row.item.question}`}
                          onClick={() => setDeletingRow(row)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Question Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRow ? "Edit Question" : "Add Question"}
            </DialogTitle>
            <DialogDescription>
              Author the question prompt and structured answer blocks.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitQuestion} className="space-y-4">
            {!editingRow && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium">Topic</span>
                  <Select
                    value={targetTopicSlug}
                    onValueChange={(slug) => {
                      setTargetTopicSlug(slug);
                      const nextTopic = topics.find((t) => t.slug === slug);
                      setTargetSectionSlug(nextTopic?.sections?.[0]?.slug ?? "");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {topics.map((t) => (
                        <SelectItem key={t.slug} value={t.slug}>
                          {t.name} ({t.track})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedFormTopic?.sections &&
                  selectedFormTopic.sections.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium">Section</span>
                      <Select
                        value={targetSectionSlug}
                        onValueChange={setTargetSectionSlug}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedFormTopic.sections.map((sec) => (
                            <SelectItem key={sec.slug} value={sec.slug}>
                              {sec.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="question-prompt"
                className="block text-xs font-medium"
              >
                Question
              </label>
              <Input
                id="question-prompt"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="e.g. What is the difference between == and === in JavaScript?"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="question-paragraph"
                className="block text-xs font-medium"
              >
                Answer summary (paragraph)
              </label>
              <Textarea
                id="question-paragraph"
                rows={3}
                value={paragraphText}
                onChange={(e) => setParagraphText(e.target.value)}
                placeholder="Concise explanation..."
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="question-bullets"
                className="block text-xs font-medium"
              >
                Key points (one bullet per line)
              </label>
              <Textarea
                id="question-bullets"
                rows={3}
                value={bulletsText}
                onChange={(e) => setBulletsText(e.target.value)}
                placeholder="Point 1&#10;Point 2"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="question-code"
                className="block text-xs font-medium"
              >
                Code example (optional)
              </label>
              <Textarea
                id="question-code"
                rows={3}
                value={codeText}
                onChange={(e) => setCodeText(e.target.value)}
                placeholder="const example = true;"
                className="font-mono text-xs"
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
                {editingRow ? "Save Changes" : "Add Question"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Question Dialog */}
      <Dialog
        open={Boolean(deletingRow)}
        onOpenChange={(open) => {
          if (!open) setDeletingRow(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete question?</DialogTitle>
            <DialogDescription>
              This removes <strong>{deletingRow?.item.question}</strong> from{" "}
              {deletingRow?.topicName}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingRow(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Delete Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
