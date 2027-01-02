"use client";

import { useMemo, useState, type ClipboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileCode,
  Sparkles,
  Trash2,
  Upload,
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
  htmlClipboardToMarkdown,
  parseBulkQuestionsJson,
  parseBulkQuestionsMarkdown,
} from "@/features/admin/lib/content-parsers";
import {
  getAdminTopics,
  saveAdminTopics,
} from "@/features/admin/lib/content-store";
import type {
  AnswerBlock,
  QuestionItem,
  TechTopic,
} from "@/features/interview-prep/data";

interface StagedQuestion {
  tempId: string;
  question: string;
  blocks: AnswerBlock[];
  selected: boolean;
}

const SAMPLE_MARKDOWN = `### 1. What is the difference between let, const, and var?
var is function-scoped and hoisted with undefined, while let and const are block-scoped and remain in the Temporal Dead Zone until initialized.
- var can be redeclared in the same scope
- let can be reassigned, const cannot

### 2. How does event delegation work in the DOM?
Event delegation attaches a single listener to a parent element instead of individual child nodes, relying on event bubbling.
\`\`\`js
document.getElementById("list").addEventListener("click", (e) => {
  if (e.target.matches("li")) console.log(e.target.textContent);
});
\`\`\``;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      question: "What is React.memo?",
      blocks: [
        {
          type: "paragraph",
          text: "React.memo is a higher-order component that memoizes rendered output and skips re-rendering when props are shallowly equal.",
        },
        {
          type: "bullets",
          items: [
            "Best for pure functional components with stable props",
            "Accepts an optional custom comparison function",
          ],
        },
      ],
    },
  ],
  null,
  2
);

export function BulkQuestionsWorkspace() {
  const router = useRouter();
  const [topics, setTopics] = useState<TechTopic[]>(() => getAdminTopics());
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string>(
    () => topics[0]?.slug ?? ""
  );
  const [selectedSectionSlug, setSelectedSectionSlug] = useState<string>(
    () => topics[0]?.sections?.[0]?.slug ?? ""
  );

  const [inputMode, setInputMode] = useState<"markdown" | "json">("markdown");
  const [rawInput, setRawInput] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedQuestion[]>([]);
  const [copiedSample, setCopiedSample] = useState(false);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.slug === selectedTopicSlug) ?? topics[0],
    [topics, selectedTopicSlug]
  );
  const availableSections = selectedTopic?.sections ?? [];

  const existingQuestionSet = useMemo(() => {
    const set = new Set<string>();
    if (!selectedTopic) return set;
    const collect = (items: QuestionItem[]) => {
      for (const q of items) {
        set.add(q.question.trim().toLowerCase());
      }
    };
    if (selectedTopic.sections && selectedTopic.sections.length > 0) {
      for (const sec of selectedTopic.sections) collect(sec.questions);
    } else if (selectedTopic.questions) {
      collect(selectedTopic.questions);
    }
    return set;
  }, [selectedTopic]);

  const handleTopicChange = (slug: string) => {
    setSelectedTopicSlug(slug);
    const next = topics.find((t) => t.slug === slug);
    setSelectedSectionSlug(next?.sections?.[0]?.slug ?? "");
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (inputMode !== "markdown") return;
    const html = e.clipboardData.getData("text/html");
    if (
      html &&
      (html.includes("<h") || html.includes("<li") || html.includes("<pre"))
    ) {
      const md = htmlClipboardToMarkdown(html);
      if (md) {
        e.preventDefault();
        setRawInput((prev) => (prev ? `${prev}\n\n${md}` : md));
      }
    }
  };

  const handleParse = () => {
    setParseError(null);
    if (!rawInput.trim()) {
      setParseError("Paste some questions first.");
      return;
    }

    if (inputMode === "markdown") {
      const parsed = parseBulkQuestionsMarkdown(rawInput);
      if (parsed.length === 0) {
        setParseError(
          "No questions detected. Start each question with a heading (### Question?), Q: Question?, or numbered bold (1. **Question?**)."
        );
        return;
      }
      setStaged(
        parsed.map((item, idx) => {
          const isDup = existingQuestionSet.has(
            item.question.trim().toLowerCase()
          );
          return {
            tempId: `staged-${Date.now()}-${idx}`,
            question: item.question,
            blocks: item.blocks,
            selected: !isDup && item.blocks.length > 0,
          };
        })
      );
      return;
    }

    const { items, error } = parseBulkQuestionsJson(rawInput);
    if (error) {
      setParseError(error);
      return;
    }
    if (items.length === 0) {
      setParseError("No valid questions found in JSON array.");
      return;
    }

    setStaged(
      items.map((item, idx) => {
        const isDup = existingQuestionSet.has(
          item.question.trim().toLowerCase()
        );
        return {
          tempId: `staged-${Date.now()}-${idx}`,
          question: item.question,
          blocks: item.blocks,
          selected: !isDup && item.blocks.length > 0,
        };
      })
    );
  };

  const stagedWithStatus = useMemo(
    () =>
      staged.map((row) => {
        const isDuplicate = existingQuestionSet.has(
          row.question.trim().toLowerCase()
        );
        const isIncomplete = !row.question.trim() || row.blocks.length === 0;
        return { ...row, isDuplicate, isIncomplete };
      }),
    [staged, existingQuestionSet]
  );

  const readyCount = stagedWithStatus.filter(
    (r) => r.selected && !r.isIncomplete
  ).length;
  const duplicateCount = stagedWithStatus.filter((r) => r.isDuplicate).length;

  const handleCommitImport = () => {
    if (!selectedTopic) return;
    const toImport = stagedWithStatus.filter(
      (r) => r.selected && !r.isIncomplete
    );
    if (toImport.length === 0) return;

    const baseTime = Date.now();
    const newItems: QuestionItem[] = toImport.map((r, idx) => ({
      id: `q-${baseTime}-${idx}`,
      question: r.question.trim(),
      blocks: r.blocks,
    }));

    const nextTopics = topics.map((topic) => {
      if (topic.slug !== selectedTopic.slug) return topic;
      if (topic.sections && topic.sections.length > 0) {
        const targetSec = selectedSectionSlug || topic.sections[0].slug;
        return {
          ...topic,
          sections: topic.sections.map((sec) =>
            sec.slug === targetSec
              ? { ...sec, questions: [...sec.questions, ...newItems] }
              : sec
          ),
        };
      }
      return {
        ...topic,
        questions: [...(topic.questions ?? []), ...newItems],
      };
    });

    setTopics(nextTopics);
    saveAdminTopics(nextTopics);
    router.push("/admin/questions");
  };

  const handleCopySample = async () => {
    const text = inputMode === "markdown" ? SAMPLE_MARKDOWN : SAMPLE_JSON;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSample(true);
      window.setTimeout(() => setCopiedSample(false), 1800);
    } catch {
      setRawInput(text);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Bulk Import Questions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste multiple questions directly from ChatGPT, Google Docs, or
            JSON — review and deduplicate before saving.
          </p>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href="/admin/questions">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Questions</span>
          </Link>
        </Button>
      </div>

      {/* Step 1: Target Placement */}
      <Card padding="compact">
        <CardHeader>
          <CardTitle className="text-base">1. Target Topic &amp; Section</CardTitle>
          <CardDescription>
            All imported questions in this batch will be added here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Topic</label>
            <Select
              value={selectedTopic?.slug ?? ""}
              onValueChange={handleTopicChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select topic" />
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

      {/* Step 2: Paste & Parse */}
      <Card padding="compact">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                2. Paste from ChatGPT, Google Docs, or JSON
              </CardTitle>
              <CardDescription>
                {inputMode === "markdown"
                  ? "Use headings (### Question?) or Q: prefixes to separate questions."
                  : "Paste a JSON array of { question, blocks } objects."}
              </CardDescription>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
              <Button
                type="button"
                variant={inputMode === "markdown" ? "soft" : "ghost"}
                size="sm"
                onClick={() => {
                  setInputMode("markdown");
                  setParseError(null);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>ChatGPT / Docs</span>
              </Button>
              <Button
                type="button"
                variant={inputMode === "json" ? "soft" : "ghost"}
                size="sm"
                onClick={() => {
                  setInputMode("json");
                  setParseError(null);
                }}
              >
                <FileCode className="h-3.5 w-3.5" />
                <span>JSON</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {parseError && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {parseError}
            </div>
          )}

          <Textarea
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onPaste={handlePaste}
            rows={11}
            className={inputMode === "json" ? "font-mono text-xs" : ""}
            placeholder={
              inputMode === "markdown"
                ? SAMPLE_MARKDOWN
                : SAMPLE_JSON
            }
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopySample}
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedSample ? "Copied Sample" : "Copy Sample"}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setRawInput(
                    inputMode === "markdown" ? SAMPLE_MARKDOWN : SAMPLE_JSON
                  )
                }
              >
                Load Sample
              </Button>
            </div>

            <Button type="button" onClick={handleParse}>
              <Sparkles className="h-4 w-4" />
              <span>Parse &amp; Review</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Staging & Review Table */}
      {stagedWithStatus.length > 0 && (
        <Card padding="compact">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  3. Review Staged Questions ({stagedWithStatus.length})
                </CardTitle>
                <CardDescription>
                  {readyCount} ready to import
                  {duplicateCount > 0
                    ? ` · ${duplicateCount} duplicate(s) detected`
                    : ""}
                </CardDescription>
              </div>

              <Button
                type="button"
                disabled={readyCount === 0}
                onClick={handleCommitImport}
              >
                <Upload className="h-4 w-4" />
                <span>Import {readyCount} Question{readyCount === 1 ? "" : "s"}</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-2.5">
            {stagedWithStatus.map((row) => (
              <div
                key={row.tempId}
                className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={row.selected}
                    disabled={row.isIncomplete}
                    onChange={(e) =>
                      setStaged((prev) =>
                        prev.map((item) =>
                          item.tempId === row.tempId
                            ? { ...item, selected: e.target.checked }
                            : item
                        )
                      )
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-primary"
                    aria-label={`Select ${row.question}`}
                  />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Input
                      value={row.question}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((item) =>
                            item.tempId === row.tempId
                              ? { ...item, question: e.target.value }
                              : item
                          )
                        )
                      }
                    />
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{row.blocks.length} answer block(s)</span>
                      {row.isDuplicate && (
                        <Badge variant="outline">
                          <AlertTriangle className="h-3 w-3 text-amber-500" />
                          <span>Duplicate in topic</span>
                        </Badge>
                      )}
                      {row.isIncomplete && (
                        <Badge variant="destructive">
                          <span>Missing answer blocks</span>
                        </Badge>
                      )}
                      {!row.isDuplicate && !row.isIncomplete && (
                        <Badge variant="soft">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Ready</span>
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    setStaged((prev) =>
                      prev.filter((item) => item.tempId !== row.tempId)
                    )
                  }
                  aria-label="Remove staged question"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
