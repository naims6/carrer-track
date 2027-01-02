"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  FolderCog,
  Layers,
  Pencil,
  Plus,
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
import { ManageTaxonomyDialog } from "@/features/admin/components/ManageTaxonomyDialog";
import {
  getAdminTopics,
  getAdminTracks,
  saveAdminTopics,
  saveAdminTracks,
} from "@/features/admin/lib/content-store";
import {
  getTopicQuestionCount,
  type CareerTrack,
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

function flattenTopic(topic: TechTopic): FlatQuestionRow[] {
  const rows: FlatQuestionRow[] = [];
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
  return rows;
}

export function QuestionsManagementWorkspace() {
  const [tracks, setTracks] = useState<CareerTrack[]>(() => getAdminTracks());
  const [topics, setTopics] = useState<TechTopic[]>(() => getAdminTopics());
  const [selectedTrackId, setSelectedTrackId] = useState<CareerTrackId>(
    () => tracks[0]?.id ?? "fullstack"
  );
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string>(() => {
    const first = topics.find((t) => t.track === (tracks[0]?.id ?? "fullstack"));
    return first?.slug ?? topics[0]?.slug ?? "";
  });
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [deletingRow, setDeletingRow] = useState<FlatQuestionRow | null>(null);
  const [taxonomyOpen, setTaxonomyOpen] = useState(false);

  const trackTopics = useMemo(
    () => topics.filter((t) => t.track === selectedTrackId),
    [topics, selectedTrackId]
  );

  const activeTopic = useMemo(
    () =>
      trackTopics.find((t) => t.slug === selectedTopicSlug) ?? trackTopics[0],
    [trackTopics, selectedTopicSlug]
  );

  const activeSections = activeTopic?.sections ?? [];

  const topicRows = useMemo(
    () => (activeTopic ? flattenTopic(activeTopic) : []),
    [activeTopic]
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topicRows.filter((row) => {
      if (sectionFilter !== "all" && row.sectionSlug !== sectionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.item.question.toLowerCase().includes(q) ||
        (row.sectionName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [topicRows, sectionFilter, query]);

  const handleSelectTrack = (trackId: CareerTrackId) => {
    setSelectedTrackId(trackId);
    const firstTopic = topics.find((t) => t.track === trackId);
    setSelectedTopicSlug(firstTopic?.slug ?? "");
    setSectionFilter("all");
    setQuery("");
  };

  const handleSelectTopic = (slug: string) => {
    setSelectedTopicSlug(slug);
    setSectionFilter("all");
    setQuery("");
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

    setTopics(nextTopics);
    saveAdminTopics(nextTopics);
    setDeletingRow(null);
  };

  const addQuestionHref = activeTopic
    ? `/admin/questions/new?track=${encodeURIComponent(selectedTrackId)}&topic=${encodeURIComponent(activeTopic.slug)}`
    : "/admin/questions/new";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Interview Questions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a career track and topic below to browse, add, or edit Q&amp;A
            items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTaxonomyOpen(true)}
          >
            <FolderCog className="h-4 w-4" />
            <span>Manage Tracks &amp; Topics</span>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/${selectedTrackId}`}>
              <ExternalLink className="h-4 w-4" />
              <span>View Live Track</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/questions/bulk">
              <Upload className="h-4 w-4" />
              <span>Bulk Import</span>
            </Link>
          </Button>
          <Button asChild variant="default" size="sm">
            <Link href={addQuestionHref}>
              <Plus className="h-4 w-4" />
              <span>Add Question</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Track & Topic Selectors */}
      <Card padding="compact">
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Career Track
            </label>
            <Select
              value={selectedTrackId}
              onValueChange={(val) => handleSelectTrack(val)}
            >
              <SelectTrigger aria-label="Select career track" className="w-full">
                <SelectValue placeholder="Select career track" />
              </SelectTrigger>
              <SelectContent>
                {tracks.map((track) => {
                  const list = topics.filter((t) => t.track === track.id);
                  const count = list.reduce(
                    (sum, t) => sum + getTopicQuestionCount(t),
                    0
                  );
                  return (
                    <SelectItem key={track.id} value={track.id}>
                      {track.label} ({count} Qs)
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Topic in{" "}
              {tracks.find((t) => t.id === selectedTrackId)?.label ?? "Track"}
            </label>
            <Select
              value={activeTopic?.slug ?? ""}
              onValueChange={handleSelectTopic}
              disabled={trackTopics.length === 0}
            >
              <SelectTrigger aria-label="Select topic" className="w-full">
                <SelectValue
                  placeholder={
                    trackTopics.length === 0
                      ? "No topics in this track"
                      : "Select topic"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {trackTopics.map((topic) => {
                  const qCount = getTopicQuestionCount(topic);
                  return (
                    <SelectItem key={topic.slug} value={topic.slug}>
                      {topic.name} ({qCount} Qs)
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
            {activeTopic ? (
              <div className="flex w-full items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                <span>
                  <strong className="text-foreground">{activeTopic.name}</strong>
                  {activeTopic.sections
                    ? ` · ${activeTopic.sections.length} sections`
                    : " · Direct Q&A"}
                </span>
                <Badge variant="soft">
                  {getTopicQuestionCount(activeTopic)} Qs
                </Badge>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setTaxonomyOpen(true)}
              >
                <Plus className="h-4 w-4" />
                <span>Create First Topic</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Questions in Selected Topic */}
      {activeTopic && (
        <Card padding="none">
          <CardHeader className="border-b border-border py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  <span>{activeTopic.name} Questions</span>
                </CardTitle>
                <CardDescription>
                  Showing {filteredRows.length} of {topicRows.length} questions
                  in {activeTopic.name}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search in topic..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                    aria-label="Search questions in topic"
                  />
                </div>

                {activeSections.length > 0 && (
                  <Select
                    value={sectionFilter}
                    onValueChange={setSectionFilter}
                  >
                    <SelectTrigger
                      className="w-full sm:w-48"
                      aria-label="Filter by section"
                    >
                      <SelectValue placeholder="All sections" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All sections</SelectItem>
                      {activeSections.map((sec) => (
                        <SelectItem key={sec.slug} value={sec.slug}>
                          {sec.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Button asChild size="sm">
                  <Link href={addQuestionHref}>
                    <Plus className="h-4 w-4" />
                    <span>Add to {activeTopic.name}</span>
                  </Link>
                </Button>
              </div>
            </div>
          </CardHeader>

          {filteredRows.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">No matching questions</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try clearing the search or add a new question to{" "}
                {activeTopic.name}.
              </p>
            </CardContent>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                    <th className="px-4 py-3">Question</th>
                    {activeSections.length > 0 && (
                      <th className="hidden px-4 py-3 md:table-cell">
                        Section
                      </th>
                    )}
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
                      {activeSections.length > 0 && (
                        <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                          {row.sectionName ?? "—"}
                        </td>
                      )}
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
      )}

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

      <ManageTaxonomyDialog
        open={taxonomyOpen}
        onOpenChange={setTaxonomyOpen}
        tracks={tracks}
        topics={topics}
        selectedTrackId={selectedTrackId}
        selectedTopicSlug={activeTopic?.slug ?? ""}
        onSaveTracks={(next) => {
          setTracks(next);
          saveAdminTracks(next);
          if (!next.some((t) => t.id === selectedTrackId) && next[0]) {
            handleSelectTrack(next[0].id);
          }
        }}
        onSaveTopics={(next) => {
          setTopics(next);
          saveAdminTopics(next);
        }}
      />
    </div>
  );
}
