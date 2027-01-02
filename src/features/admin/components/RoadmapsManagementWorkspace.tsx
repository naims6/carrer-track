"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getAdminRoadmaps,
  resetAdminRoadmaps,
  saveAdminRoadmaps,
} from "@/features/admin/lib/content-store";
import { CreateRoadmapDialog } from "@/features/roadmap/components/CreateRoadmapDialog";
import { NodeInspectorPanel } from "@/features/roadmap/components/NodeInspectorPanel";
import { RoadmapLevelView } from "@/features/roadmap/components/levels-mode/RoadmapLevelView";
import type { CustomNodeInput } from "@/features/roadmap/context/CustomRoadmapsContext";
import {
  getDefaultStackSelections,
  getNodeLevel,
  getTrackLevels,
  type RoadmapAccent,
  type RoadmapLevel,
  type RoadmapNode,
  type RoadmapTrack,
} from "@/features/roadmap/data";

export function RoadmapsManagementWorkspace() {
  const searchParams = useSearchParams();
  const initialTrackParam = searchParams.get("track");

  const [tracks, setTracks] = useState<RoadmapTrack[]>(() => getAdminRoadmaps());
  const [selectedTrackId, setSelectedTrackId] = useState<string>(
    () => initialTrackParam || tracks[0]?.id || "fullstack"
  );
  const [activeLevelByTrack, setActiveLevelByTrack] = useState<
    Record<string, number>
  >({});
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null);
  const [autoFocusNodeId, setAutoFocusNodeId] = useState<string | null>(null);
  const [editMetaOpen, setEditMetaOpen] = useState(false);
  const [confirmDeleteTrack, setConfirmDeleteTrack] = useState(false);
  const [stackSelectionsByTrack, setStackSelectionsByTrack] = useState<
    Record<string, Record<string, string>>
  >({});

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? tracks[0],
    [tracks, selectedTrackId]
  );

  const activeLevels = useMemo(
    () => (activeTrack ? getTrackLevels(activeTrack) : []),
    [activeTrack]
  );

  const activeLevel = useMemo(() => {
    if (!activeTrack) return 1;
    const requested = activeLevelByTrack[activeTrack.id] ?? 1;
    return (
      activeLevels.find((l) => l.level === requested)?.level ??
      activeLevels[0]?.level ??
      1
    );
  }, [activeTrack, activeLevels, activeLevelByTrack]);

  const inspectedNode = useMemo(
    () => activeTrack?.nodes.find((n) => n.id === inspectedNodeId) ?? null,
    [activeTrack, inspectedNodeId]
  );

  const occupiedLevels = useMemo(() => {
    if (!activeTrack) return [];
    const set = new Set<number>();
    for (const node of activeTrack.nodes) {
      set.add(getNodeLevel(node));
    }
    return Array.from(set);
  }, [activeTrack]);

  const updateTracks = (next: RoadmapTrack[]) => {
    setTracks(next);
    saveAdminRoadmaps(next);
  };

  const handleTrackChange = (nextId: string) => {
    setSelectedTrackId(nextId);
    setInspectedNodeId(null);
    setAutoFocusNodeId(null);
    setConfirmDeleteTrack(false);
  };

  const handleSelectLevel = (levelNumber: number) => {
    if (!activeTrack) return;
    setActiveLevelByTrack((prev) => ({
      ...prev,
      [activeTrack.id]: levelNumber,
    }));
    setInspectedNodeId(null);
  };

  const handleSelectStackOption = (choiceGroupId: string, optionId: string) => {
    if (!activeTrack) return;
    setStackSelectionsByTrack((prev) => ({
      ...prev,
      [activeTrack.id]: {
        ...(prev[activeTrack.id] ?? getDefaultStackSelections(activeTrack)),
        [choiceGroupId]: optionId,
      },
    }));
  };

  const handleUpdateRoadmapMeta = (values: {
    title: string;
    accent: RoadmapAccent;
  }) => {
    if (!activeTrack) return;
    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id
          ? { ...t, title: values.title, accent: values.accent }
          : t
      )
    );
    setEditMetaOpen(false);
  };

  const handleDeleteTrack = () => {
    if (!activeTrack || tracks.length <= 1) return;
    const remaining = tracks.filter((t) => t.id !== activeTrack.id);
    updateTracks(remaining);
    setSelectedTrackId(remaining[0].id);
    setInspectedNodeId(null);
    setConfirmDeleteTrack(false);
  };

  const handleAddStepInLevel = (levelNumber: number) => {
    if (!activeTrack) return;
    if (activeTrack.nodes.some((n) => getNodeLevel(n) === levelNumber)) {
      return;
    }

    const existing = [...activeTrack.nodes].sort((a, b) => a.step - b.step);
    const newId = `${activeTrack.id}-node-${Date.now()}`;
    const newNode: RoadmapNode = {
      id: newId,
      step: existing.length + 1,
      level: levelNumber,
      title: `Step ${existing.length + 1}`,
      subtitle: "",
      iconKey: "code",
      col: 1,
      row: existing.length + 1,
      description: "",
      topics: [],
    };

    const nextNodes = [...existing, newNode].map((n, idx) => ({
      ...n,
      step: idx + 1,
      row: idx + 1,
    }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, nodes: nextNodes } : t
      )
    );
    setInspectedNodeId(newId);
    setAutoFocusNodeId(newId);
  };

  const handleUpdateNode = (
    nodeId: string,
    patch: Partial<CustomNodeInput>
  ) => {
    if (!activeTrack) return;
    const updatedNodes = activeTrack.nodes.map((node) => {
      if (node.id !== nodeId) return node;
      return {
        ...node,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
        ...(patch.description !== undefined
          ? { description: patch.description }
          : {}),
        ...(patch.iconKey !== undefined ? { iconKey: patch.iconKey } : {}),
        ...(patch.topics !== undefined ? { topics: patch.topics } : {}),
        ...(patch.topicDetails !== undefined
          ? { topicDetails: patch.topicDetails }
          : {}),
        ...(patch.level !== undefined ? { level: patch.level } : {}),
      };
    });

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, nodes: updatedNodes } : t
      )
    );
  };

  const handleDeleteNode = (node: RoadmapNode) => {
    if (!activeTrack) return;
    const remaining = activeTrack.nodes
      .filter((n) => n.id !== node.id)
      .sort((a, b) => a.step - b.step)
      .map((n, idx) => ({ ...n, step: idx + 1, row: idx + 1 }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, nodes: remaining } : t
      )
    );
    if (inspectedNodeId === node.id) {
      setInspectedNodeId(null);
    }
  };

  const handleAddLevel = () => {
    if (!activeTrack) return;
    const levels = getTrackLevels(activeTrack);
    const nextNumber =
      levels.reduce((max, l) => Math.max(max, l.level), 0) + 1;
    const nextLevel: RoadmapLevel = {
      level: nextNumber,
      slug: `level-${nextNumber}`,
      title: `Level ${nextNumber}`,
      summary: "",
    };

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id
          ? { ...t, levels: [...levels, nextLevel] }
          : t
      )
    );
    handleSelectLevel(nextNumber);
  };

  const handleUpdateLevel = (
    levelNumber: number,
    patch: { title?: string; summary?: string }
  ) => {
    if (!activeTrack) return;
    const levels = getTrackLevels(activeTrack);
    const nextLevels = levels.map((lvl) =>
      lvl.level === levelNumber
        ? {
            ...lvl,
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
          }
        : lvl
    );

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, levels: nextLevels } : t
      )
    );
  };

  const handleDeleteLevel = (levelNumber: number) => {
    if (!activeTrack) return;
    const levels = getTrackLevels(activeTrack);
    if (levels.length <= 1) return;

    const remainingLevels = levels.filter((l) => l.level !== levelNumber);
    const renumberedLevels: RoadmapLevel[] = remainingLevels.map((l, idx) => ({
      ...l,
      level: idx + 1,
      slug: `level-${idx + 1}`,
    }));

    const levelRemap = new Map<number, number>();
    remainingLevels.forEach((l, idx) => levelRemap.set(l.level, idx + 1));

    const updatedNodes = activeTrack.nodes
      .filter((n) => getNodeLevel(n) !== levelNumber)
      .map((n) => ({
        ...n,
        level: levelRemap.get(getNodeLevel(n)) ?? 1,
      }))
      .sort((a, b) => a.step - b.step)
      .map((n, idx) => ({ ...n, step: idx + 1, row: idx + 1 }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id
          ? { ...t, levels: renumberedLevels, nodes: updatedNodes }
          : t
      )
    );
    if (inspectedNode && getNodeLevel(inspectedNode) === levelNumber) {
      setInspectedNodeId(null);
    }
    handleSelectLevel(1);
  };

  const handleReorderLevel = (
    levelNumber: number,
    direction: "up" | "down"
  ) => {
    if (!activeTrack) return;
    const levels = [...getTrackLevels(activeTrack)];
    const index = levels.findIndex((l) => l.level === levelNumber);
    if (index === -1) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= levels.length) return;

    const [moved] = levels.splice(index, 1);
    levels.splice(targetIndex, 0, moved);

    const levelRemap = new Map<number, number>();
    const renumberedLevels: RoadmapLevel[] = levels.map((l, idx) => {
      const nextNum = idx + 1;
      levelRemap.set(l.level, nextNum);
      return { ...l, level: nextNum, slug: `level-${nextNum}` };
    });

    const updatedNodes = activeTrack.nodes.map((n) => ({
      ...n,
      level: levelRemap.get(getNodeLevel(n)) ?? getNodeLevel(n),
    }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id
          ? { ...t, levels: renumberedLevels, nodes: updatedNodes }
          : t
      )
    );
    handleSelectLevel(targetIndex + 1);
  };

  const handleResetAll = () => {
    const seeded = resetAdminRoadmaps();
    setTracks(seeded);
    setSelectedTrackId(seeded[0]?.id ?? "fullstack");
    setInspectedNodeId(null);
    setAutoFocusNodeId(null);
    setConfirmDeleteTrack(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-bold tracking-tight">
              Roadmap Editor
            </h1>
            {activeTrack && (
              <Badge variant="soft">
                {activeLevels.length} levels · {activeTrack.nodes.length} steps
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Full level, step, topic, and subtopic editing — identical to the
            custom roadmap builder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleResetAll}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset Defaults</span>
          </Button>
          {activeTrack && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/roadmap/${activeTrack.id}`}>
                <ExternalLink className="h-4 w-4" />
                <span>View Live</span>
              </Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link href="/admin/roadmaps/new">
              <Plus className="h-4 w-4" />
              <span>Create Roadmap</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Track Switcher & Metadata Controls */}
      <Card padding="compact">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={activeTrack?.id ?? ""}
              onValueChange={handleTrackChange}
            >
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue placeholder="Select roadmap" />
              </SelectTrigger>
              <SelectContent>
                {tracks.map((track) => (
                  <SelectItem key={track.id} value={track.id}>
                    {track.title} ({track.nodes.length} steps)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {activeTrack && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditMetaOpen(true)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Rename / Accent</span>
                </Button>

                {tracks.length > 1 && !confirmDeleteTrack && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteTrack(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    <span className="text-destructive">Delete</span>
                  </Button>
                )}

                {confirmDeleteTrack && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteTrack}
                    >
                      Confirm Delete
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteTrack(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Click any step card below to edit its topics, subtopics, icon, or
            description.
          </p>
        </div>
      </Card>

      {/* Main Level Workspace + Node Inspector */}
      {activeTrack && (
        <div className="flex min-h-[680px] overflow-hidden rounded-xl border border-border bg-background">
          <div className="min-w-0 flex-1">
            <RoadmapLevelView
              track={activeTrack}
              activeLevel={activeLevel}
              onSelectLevel={handleSelectLevel}
              getNodeProgress={(node) => ({
                completed: 0,
                total: node.topics.length,
                isComplete: false,
              })}
              isTopicLearned={() => false}
              onToggleTopic={() => {}}
              onToggleNode={() => {}}
              isEditMode
              selectedNodeId={inspectedNodeId}
              stackSelections={stackSelectionsByTrack[activeTrack.id]}
              onSelectStackOption={handleSelectStackOption}
              onSelectNode={(node) => {
                setAutoFocusNodeId(null);
                setInspectedNodeId((prev) =>
                  prev === node.id ? null : node.id
                );
              }}
              onUpdateNode={handleUpdateNode}
              onDeleteNode={handleDeleteNode}
              onAddStepInLevel={handleAddStepInLevel}
              onAddLevel={handleAddLevel}
              onUpdateLevel={handleUpdateLevel}
              onDeleteLevel={handleDeleteLevel}
              onReorderLevel={handleReorderLevel}
            />
          </div>

          {inspectedNode && (
            <NodeInspectorPanel
              key={inspectedNode.id}
              node={inspectedNode}
              levels={activeLevels}
              occupiedLevels={occupiedLevels}
              autoFocusTitle={autoFocusNodeId === inspectedNode.id}
              onChange={handleUpdateNode}
              onDelete={handleDeleteNode}
              onClose={() => {
                setInspectedNodeId(null);
                setAutoFocusNodeId(null);
              }}
            />
          )}
        </div>
      )}

      {/* Rename / Accent Dialog */}
      {activeTrack && (
        <CreateRoadmapDialog
          open={editMetaOpen}
          onOpenChange={setEditMetaOpen}
          mode="edit"
          initialTitle={activeTrack.title}
          initialAccent={activeTrack.accent}
          onSubmit={handleUpdateRoadmapMeta}
        />
      )}
    </div>
  );
}
