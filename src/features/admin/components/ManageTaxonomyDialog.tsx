"use client";

import { useState } from "react";
import { FolderPlus, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  getTopicQuestionCount,
  type CareerTrack,
  type TechSection,
  type TechTopic,
} from "@/features/interview-prep/data";
import { cn } from "@/lib/utils";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface ManageTaxonomyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracks: CareerTrack[];
  topics: TechTopic[];
  selectedTrackId: string;
  selectedTopicSlug: string;
  onSaveTracks: (next: CareerTrack[]) => void;
  onSaveTopics: (next: TechTopic[]) => void;
}

type TabMode = "tracks" | "topics" | "sections";

export function ManageTaxonomyDialog({
  open,
  onOpenChange,
  tracks,
  topics,
  selectedTrackId,
  selectedTopicSlug,
  onSaveTracks,
  onSaveTopics,
}: ManageTaxonomyDialogProps) {
  const [tab, setTab] = useState<TabMode>("topics");

  // Track form state
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [trackLabel, setTrackLabel] = useState("");
  const [trackSlug, setTrackSlug] = useState("");
  const [trackDesc, setTrackDesc] = useState("");

  // Topic form state
  const [topicTrackId, setTopicTrackId] = useState(selectedTrackId);
  const [editingTopicSlug, setEditingTopicSlug] = useState<string | null>(null);
  const [topicName, setTopicName] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [topicDesc, setTopicDesc] = useState("");
  const [topicAliases, setTopicAliases] = useState("");
  const [topicHasSections, setTopicHasSections] = useState(true);

  // Section form state
  const [sectionTopicSlug, setSectionTopicSlug] = useState(selectedTopicSlug);
  const [editingSectionSlug, setEditingSectionSlug] = useState<string | null>(
    null
  );
  const [sectionName, setSectionName] = useState("");
  const [sectionSlug, setSectionSlug] = useState("");
  const [sectionDesc, setSectionDesc] = useState("");

  const [error, setError] = useState<string | null>(null);

  const resetTrackForm = () => {
    setEditingTrackId(null);
    setTrackLabel("");
    setTrackSlug("");
    setTrackDesc("");
    setError(null);
  };

  const resetTopicForm = () => {
    setEditingTopicSlug(null);
    setTopicName("");
    setTopicSlug("");
    setTopicDesc("");
    setTopicAliases("");
    setTopicHasSections(true);
    setError(null);
  };

  const resetSectionForm = () => {
    setEditingSectionSlug(null);
    setSectionName("");
    setSectionSlug("");
    setSectionDesc("");
    setError(null);
  };

  // --- Track Handlers ---
  const handleSaveTrack = () => {
    const label = trackLabel.trim();
    const id = slugify(trackSlug || label);
    if (!label || !id) {
      setError("Track name and slug are required.");
      return;
    }

    if (editingTrackId) {
      if (
        id !== editingTrackId &&
        tracks.some((t) => t.id === id)
      ) {
        setError(`A track with slug "${id}" already exists.`);
        return;
      }
      const nextTracks = tracks.map((t) =>
        t.id === editingTrackId
          ? { id, label, description: trackDesc.trim() }
          : t
      );
      onSaveTracks(nextTracks);
      if (id !== editingTrackId) {
        onSaveTopics(
          topics.map((top) =>
            top.track === editingTrackId ? { ...top, track: id } : top
          )
        );
      }
      resetTrackForm();
      return;
    }

    if (tracks.some((t) => t.id === id)) {
      setError(`A track with slug "${id}" already exists.`);
      return;
    }

    onSaveTracks([
      ...tracks,
      {
        id,
        label,
        description:
          trackDesc.trim() ||
          `Interview preparation questions for ${label}.`,
      },
    ]);
    resetTrackForm();
  };

  const handleDeleteTrack = (id: string) => {
    if (tracks.length <= 1) {
      setError("At least one career track must exist.");
      return;
    }
    const remainingTracks = tracks.filter((t) => t.id !== id);
    onSaveTracks(remainingTracks);
    onSaveTopics(topics.filter((t) => t.track !== id));
    if (editingTrackId === id) resetTrackForm();
  };

  // --- Topic Handlers ---
  const handleSaveTopic = () => {
    const name = topicName.trim();
    const slug = slugify(topicSlug || name);
    if (!name || !slug || !topicTrackId) {
      setError("Topic name, slug, and career track are required.");
      return;
    }

    const aliases = topicAliases
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean);

    if (editingTopicSlug) {
      if (
        slug !== editingTopicSlug &&
        topics.some((t) => t.slug === slug)
      ) {
        setError(`A topic with slug "${slug}" already exists.`);
        return;
      }
      const nextTopics = topics.map((t) => {
        if (t.slug !== editingTopicSlug) return t;
        return {
          ...t,
          slug,
          name,
          track: topicTrackId,
          aliases: aliases.length > 0 ? aliases : [slug],
          description: topicDesc.trim(),
        };
      });
      onSaveTopics(nextTopics);
      resetTopicForm();
      return;
    }

    if (topics.some((t) => t.slug === slug)) {
      setError(`A topic with slug "${slug}" already exists.`);
      return;
    }

    const newTopic: TechTopic = {
      slug,
      name,
      track: topicTrackId,
      aliases: aliases.length > 0 ? aliases : [slug],
      description:
        topicDesc.trim() || `${name} interview questions and answers.`,
      ...(topicHasSections
        ? {
            sections: [
              {
                slug: "fundamentals",
                name: "Fundamentals",
                description: `Core ${name} concepts and fundamentals.`,
                questions: [],
              },
            ],
          }
        : { questions: [] }),
    };

    onSaveTopics([...topics, newTopic]);
    resetTopicForm();
  };

  const handleDeleteTopic = (slug: string) => {
    onSaveTopics(topics.filter((t) => t.slug !== slug));
    if (editingTopicSlug === slug) resetTopicForm();
  };

  // --- Section Handlers ---
  const activeSectionTopic =
    topics.find((t) => t.slug === sectionTopicSlug) ?? topics[0];

  const handleSaveSection = () => {
    if (!activeSectionTopic) return;
    const name = sectionName.trim();
    const slug = slugify(sectionSlug || name);
    if (!name || !slug) {
      setError("Section name and slug are required.");
      return;
    }

    const existingSections = activeSectionTopic.sections ?? [];

    if (editingSectionSlug) {
      if (
        slug !== editingSectionSlug &&
        existingSections.some((s) => s.slug === slug)
      ) {
        setError(`Section slug "${slug}" already exists in this topic.`);
        return;
      }
      const nextTopics = topics.map((t) => {
        if (t.slug !== activeSectionTopic.slug) return t;
        return {
          ...t,
          sections: (t.sections ?? []).map((s) =>
            s.slug === editingSectionSlug
              ? { ...s, slug, name, description: sectionDesc.trim() }
              : s
          ),
        };
      });
      onSaveTopics(nextTopics);
      resetSectionForm();
      return;
    }

    if (existingSections.some((s) => s.slug === slug)) {
      setError(`Section slug "${slug}" already exists in this topic.`);
      return;
    }

    const newSection: TechSection = {
      slug,
      name,
      description:
        sectionDesc.trim() || `${name} questions for ${activeSectionTopic.name}.`,
      questions: [],
    };

    const nextTopics = topics.map((t) => {
      if (t.slug !== activeSectionTopic.slug) return t;
      // If topic previously had direct questions and no sections, preserve them in first section if needed
      const currentSections = t.sections ?? [];
      return {
        ...t,
        sections: [...currentSections, newSection],
      };
    });
    onSaveTopics(nextTopics);
    resetSectionForm();
  };

  const handleDeleteSection = (secSlug: string) => {
    if (!activeSectionTopic) return;
    const nextTopics = topics.map((t) => {
      if (t.slug !== activeSectionTopic.slug) return t;
      return {
        ...t,
        sections: (t.sections ?? []).filter((s) => s.slug !== secSlug),
      };
    });
    onSaveTopics(nextTopics);
    if (editingSectionSlug === secSlug) resetSectionForm();
  };

  const topicsInSelectedTrack = topics.filter(
    (t) => t.track === topicTrackId
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <span>Manage Tracks, Topics &amp; Sections</span>
          </DialogTitle>
          <DialogDescription>
            Add or organize career tracks, technologies, and topic sections. All
            routes update dynamically.
          </DialogDescription>
        </DialogHeader>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
          {(
            [
              { id: "tracks", label: `Tracks (${tracks.length})` },
              { id: "topics", label: `Topics (${topics.length})` },
              { id: "sections", label: "Sections" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError(null);
              }}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                tab === item.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {/* TRACKS TAB */}
        {tab === "tracks" && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold text-foreground">
                {editingTrackId ? "Edit Career Track" : "Add New Career Track"}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  placeholder="Track Name (e.g. Mobile Dev)"
                  value={trackLabel}
                  onChange={(e) => {
                    setTrackLabel(e.target.value);
                    if (!editingTrackId) {
                      setTrackSlug(slugify(e.target.value));
                    }
                  }}
                />
                <Input
                  placeholder="URL Slug (e.g. mobile-dev)"
                  value={trackSlug}
                  onChange={(e) => setTrackSlug(e.target.value)}
                />
              </div>
              <Textarea
                rows={2}
                placeholder="Short description..."
                value={trackDesc}
                onChange={(e) => setTrackDesc(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={handleSaveTrack}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>{editingTrackId ? "Update Track" : "Add Track"}</span>
                </Button>
                {editingTrackId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={resetTrackForm}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </div>

            <div className="divide-y divide-border rounded-lg border border-border">
              {tracks.map((track) => {
                const count = topics.filter((t) => t.track === track.id).length;
                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {track.label}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          /{track.id}
                        </Badge>
                        <Badge variant="soft" className="text-[10px]">
                          {count} topic{count === 1 ? "" : "s"}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {track.description}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${track.label}`}
                        onClick={() => {
                          setEditingTrackId(track.id);
                          setTrackLabel(track.label);
                          setTrackSlug(track.id);
                          setTrackDesc(track.description);
                          setError(null);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${track.label}`}
                        onClick={() => handleDeleteTrack(track.id)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TOPICS TAB */}
        {tab === "topics" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Career Track:
              </span>
              <Select
                value={topicTrackId}
                onValueChange={(val) => {
                  setTopicTrackId(val);
                  resetTopicForm();
                }}
              >
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Select track" />
                </SelectTrigger>
                <SelectContent>
                  {tracks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold text-foreground">
                {editingTopicSlug ? "Edit Tech Topic" : "Add New Tech Topic"}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  placeholder="Tech Name (e.g. React, Kubernetes)"
                  value={topicName}
                  onChange={(e) => {
                    setTopicName(e.target.value);
                    if (!editingTopicSlug) {
                      setTopicSlug(slugify(e.target.value));
                    }
                  }}
                />
                <Input
                  placeholder="URL Slug (e.g. react)"
                  value={topicSlug}
                  onChange={(e) => setTopicSlug(e.target.value)}
                />
              </div>
              <Input
                placeholder="Search aliases, comma-separated (e.g. reactjs, hooks)"
                value={topicAliases}
                onChange={(e) => setTopicAliases(e.target.value)}
              />
              <Textarea
                rows={2}
                placeholder="Topic description..."
                value={topicDesc}
                onChange={(e) => setTopicDesc(e.target.value)}
              />
              {!editingTopicSlug && (
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Structure:
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      checked={topicHasSections}
                      onChange={() => setTopicHasSections(true)}
                    />
                    <span>With Sections (like HTML/JS)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      checked={!topicHasSections}
                      onChange={() => setTopicHasSections(false)}
                    />
                    <span>Direct Q&amp;A (like Docker)</span>
                  </label>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={handleSaveTopic}>
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>
                    {editingTopicSlug ? "Update Topic" : "Add Topic"}
                  </span>
                </Button>
                {editingTopicSlug && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={resetTopicForm}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </div>

            <div className="divide-y divide-border rounded-lg border border-border">
              {topicsInSelectedTrack.length === 0 ? (
                <p className="px-3.5 py-6 text-center text-xs text-muted-foreground">
                  No topics in this track yet. Add one above.
                </p>
              ) : (
                topicsInSelectedTrack.map((topic) => {
                  const qCount = getTopicQuestionCount(topic);
                  return (
                    <div
                      key={topic.slug}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">
                            {topic.name}
                          </span>
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px]"
                          >
                            /{topic.track}/{topic.slug}
                          </Badge>
                          <Badge variant="soft" className="text-[10px]">
                            {qCount} Qs
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {topic.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${topic.name}`}
                          onClick={() => {
                            setEditingTopicSlug(topic.slug);
                            setTopicName(topic.name);
                            setTopicSlug(topic.slug);
                            setTopicDesc(topic.description);
                            setTopicAliases(topic.aliases.join(", "));
                            setTopicTrackId(topic.track);
                            setError(null);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${topic.name}`}
                          onClick={() => handleDeleteTopic(topic.slug)}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* SECTIONS TAB */}
        {tab === "sections" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Topic:
              </span>
              <Select
                value={activeSectionTopic?.slug ?? ""}
                onValueChange={(val) => {
                  setSectionTopicSlug(val);
                  resetSectionForm();
                }}
              >
                <SelectTrigger className="w-64">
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

            {activeSectionTopic && (
              <>
                <div className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-3.5">
                  <p className="text-xs font-semibold text-foreground">
                    {editingSectionSlug
                      ? "Edit Section"
                      : `Add Section to ${activeSectionTopic.name}`}
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Input
                      placeholder="Section Name (e.g. Async & Promises)"
                      value={sectionName}
                      onChange={(e) => {
                        setSectionName(e.target.value);
                        if (!editingSectionSlug) {
                          setSectionSlug(slugify(e.target.value));
                        }
                      }}
                    />
                    <Input
                      placeholder="Section Slug (e.g. async-promises)"
                      value={sectionSlug}
                      onChange={(e) => setSectionSlug(e.target.value)}
                    />
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="Section description..."
                    value={sectionDesc}
                    onChange={(e) => setSectionDesc(e.target.value)}
                  />
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" onClick={handleSaveSection}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        {editingSectionSlug ? "Update Section" : "Add Section"}
                      </span>
                    </Button>
                    {editingSectionSlug && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={resetSectionForm}
                      >
                        Cancel Edit
                      </Button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-border rounded-lg border border-border">
                  {(activeSectionTopic.sections ?? []).length === 0 ? (
                    <p className="px-3.5 py-6 text-center text-xs text-muted-foreground">
                      This topic currently uses direct Q&amp;A without sections.
                      Add a section above if you want to organize it into
                      sections.
                    </p>
                  ) : (
                    (activeSectionTopic.sections ?? []).map((sec) => (
                      <div
                        key={sec.slug}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {sec.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="font-mono text-[10px]"
                            >
                              /{sec.slug}
                            </Badge>
                            <Badge variant="soft" className="text-[10px]">
                              {sec.questions.length} Qs
                            </Badge>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {sec.description}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${sec.name}`}
                            onClick={() => {
                              setEditingSectionSlug(sec.slug);
                              setSectionName(sec.name);
                              setSectionSlug(sec.slug);
                              setSectionDesc(sec.description);
                              setError(null);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${sec.name}`}
                            onClick={() => handleDeleteSection(sec.slug)}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
