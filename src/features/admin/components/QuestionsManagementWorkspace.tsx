"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Search,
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
  getAdminTopics,
  resetAdminTopics,
  saveAdminTopics,
} from "@/features/admin/lib/content-store";
import {
  CAREER_TRACKS,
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

export function QuestionsManagementWorkspace() {
  const [topics, setTopics] = useState<TechTopic[]>(() => getAdminTopics());
  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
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

  const updateTopics = (next: TechTopic[]) => {
    setTopics(next);
    saveAdminTopics(next);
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
          <Button asChild variant="outline" size="sm">
            <Link href="/interview-questions">
              <ExternalLink className="h-4 w-4" />
              <span>Preview Q&amp;A</span>
            </Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset Seed</span>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/questions/bulk">
              <Upload className="h-4 w-4" />
              <span>Bulk Import</span>
            </Link>
          </Button>
          <Button asChild variant="default" size="sm">
            <Link href="/admin/questions/new">
              <Plus className="h-4 w-4" />
              <span>Add Question</span>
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
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter by track"
              >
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
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter by topic"
              >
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
                  <th className="hidden px-4 py-3 md:table-cell">
                    Topic / Section
                  </th>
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
                    <td className="max-w-xl px-4 py-3">
                      <Link
                        href={`/admin/questions/${encodeURIComponent(row.topicSlug)}/${encodeURIComponent(row.item.id)}/edit`}
                        className="line-clamp-2 font-medium text-foreground hover:underline"
                      >
                        {row.item.question}
                      </Link>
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
                          asChild
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${row.item.question}`}
                        >
                          <Link
                            href={`/admin/questions/${encodeURIComponent(row.topicSlug)}/${encodeURIComponent(row.item.id)}/edit`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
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
