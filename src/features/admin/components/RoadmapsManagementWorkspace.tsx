"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Map,
  Plus,
  RotateCcw,
  Search,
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
import {
  getAdminRoadmaps,
  resetAdminRoadmaps,
  saveAdminRoadmaps,
} from "@/features/admin/lib/content-store";
import { NodeFormDialog } from "@/features/roadmap/components/NodeFormDialog";
import { NodeInspectorPanel } from "@/features/roadmap/components/NodeInspectorPanel";
import type {
  CustomNodeInput,
  NodePlacement,
} from "@/features/roadmap/context/CustomRoadmapsContext";
import type {
  RoadmapLevel,
  RoadmapNode,
  RoadmapTrack,
  RoadmapTrackId,
} from "@/features/roadmap/data";
import { NODE_ICONS } from "@/features/roadmap/lib/node-theme";
import { cn } from "@/lib/utils";

function buildFallbackLevels(nodes: RoadmapNode[]): RoadmapLevel[] {
  const maxLevel = nodes.reduce((max, n) => Math.max(max, n.level ?? 1), 1);
  return Array.from({ length: maxLevel }, (_, idx) => ({
    level: idx + 1,
    slug: `level-${idx + 1}`,
    title: `Level ${idx + 1}`,
    summary: "",
  }));
}

export function RoadmapsManagementWorkspace() {
  const [tracks, setTracks] = useState<RoadmapTrack[]>(() => getAdminRoadmaps());
  const [selectedTrackId, setSelectedTrackId] =
    useState<RoadmapTrackId>("fullstack");
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(
    () => tracks[0]?.nodes[0]?.id ?? null
  );
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? tracks[0],
    [tracks, selectedTrackId]
  );

  const activeLevels = useMemo(() => {
    if (!activeTrack) return [];
    return activeTrack.levels && activeTrack.levels.length > 0
      ? activeTrack.levels
      : buildFallbackLevels(activeTrack.nodes);
  }, [activeTrack]);

  const sortedNodes = useMemo(
    () =>
      [...(activeTrack?.nodes ?? [])].sort((a, b) => a.step - b.step),
    [activeTrack]
  );

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedNodes.filter((node) => {
      if (levelFilter !== "all" && String(node.level ?? 1) !== levelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        node.title.toLowerCase().includes(q) ||
        node.subtitle.toLowerCase().includes(q) ||
        node.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sortedNodes, query, levelFilter]);

  const inspectedNode = useMemo(
    () =>
      activeTrack?.nodes.find((n) => n.id === inspectedNodeId) ?? null,
    [activeTrack, inspectedNodeId]
  );

  const occupiedLevels = useMemo(() => {
    if (!activeTrack) return [];
    const set = new Set<number>();
    for (const node of activeTrack.nodes) {
      if (node.level) set.add(node.level);
    }
    return Array.from(set);
  }, [activeTrack]);

  const updateTracks = (next: RoadmapTrack[]) => {
    setTracks(next);
    saveAdminRoadmaps(next);
  };

  const handleTrackChange = (nextId: RoadmapTrackId) => {
    setSelectedTrackId(nextId);
    setLevelFilter("all");
    const nextTrack = tracks.find((t) => t.id === nextId);
    setInspectedNodeId(nextTrack?.nodes[0]?.id ?? null);
  };

  const handleAddNode = (
    values: CustomNodeInput,
    placement: NodePlacement
  ) => {
    if (!activeTrack) return;

    const existing = [...activeTrack.nodes].sort((a, b) => a.step - b.step);
    let insertIndex = existing.length;

    if (placement.mode === "before" && placement.targetNodeId) {
      const idx = existing.findIndex((n) => n.id === placement.targetNodeId);
      if (idx !== -1) insertIndex = idx;
    } else if (placement.mode === "after" && placement.targetNodeId) {
      const idx = existing.findIndex((n) => n.id === placement.targetNodeId);
      if (idx !== -1) insertIndex = idx + 1;
    }

    const newId = `${activeTrack.id}-node-${Date.now()}`;
    const newNode: RoadmapNode = {
      id: newId,
      step: insertIndex + 1,
      level: values.level ?? 1,
      title: values.title,
      subtitle: values.subtitle ?? "",
      iconKey: values.iconKey,
      col: 1,
      row: insertIndex + 1,
      description: values.description ?? "",
      topics: values.topics,
      ...(values.topicDetails ? { topicDetails: values.topicDetails } : {}),
    };

    const nextNodes = [...existing];
    nextNodes.splice(insertIndex, 0, newNode);
    const reindexed = nextNodes.map((n, idx) => ({ ...n, step: idx + 1 }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, nodes: reindexed } : t
      )
    );
    setInspectedNodeId(newId);
  };

  const handleInspectorChange = (
    nodeId: string,
    patch: Partial<CustomNodeInput>
  ) => {
    if (!activeTrack) return;
    updateTracks(
      tracks.map((track) =>
        track.id === activeTrack.id
          ? {
              ...track,
              nodes: track.nodes.map((node) =>
                node.id === nodeId ? { ...node, ...patch } : node
              ),
            }
          : track
      )
    );
  };

  const handleDeleteNode = (nodeToDelete: RoadmapNode) => {
    if (!activeTrack) return;
    const remaining = activeTrack.nodes
      .filter((n) => n.id !== nodeToDelete.id)
      .sort((a, b) => a.step - b.step)
      .map((n, idx) => ({ ...n, step: idx + 1 }));

    updateTracks(
      tracks.map((track) =>
        track.id === activeTrack.id ? { ...track, nodes: remaining } : track
      )
    );

    if (inspectedNodeId === nodeToDelete.id) {
      setInspectedNodeId(remaining[0]?.id ?? null);
    }
  };

  const handleMoveNode = (nodeId: string, direction: -1 | 1) => {
    if (!activeTrack) return;
    const ordered = [...activeTrack.nodes].sort((a, b) => a.step - b.step);
    const idx = ordered.findIndex((n) => n.id === nodeId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= ordered.length) return;

    const [moved] = ordered.splice(idx, 1);
    ordered.splice(targetIdx, 0, moved);
    const reindexed = ordered.map((n, i) => ({ ...n, step: i + 1 }));

    updateTracks(
      tracks.map((t) =>
        t.id === activeTrack.id ? { ...t, nodes: reindexed } : t
      )
    );
  };

  const handleReset = () => {
    const fresh = resetAdminRoadmaps();
    setTracks(fresh);
    setLevelFilter("all");
    setQuery("");
    const current = fresh.find((t) => t.id === selectedTrackId) ?? fresh[0];
    setInspectedNodeId(current?.nodes[0]?.id ?? null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Roadmaps Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select any milestone to edit icons, levels, topics, and subtopics
            with the live inspector.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTrack && (
            <Button asChild variant="outline">
              <Link href={`/roadmap/${activeTrack.id}`}>
                <ExternalLink className="h-4 w-4" />
                <span>Preview Track</span>
              </Link>
            </Button>
          )}
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset Seed</span>
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={() => setAddDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>Add Node</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="compact">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select
            value={selectedTrackId}
            onValueChange={(val) => handleTrackChange(val as RoadmapTrackId)}
          >
            <SelectTrigger className="w-full sm:w-48" aria-label="Select track">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tracks.map((track) => (
                <SelectItem key={track.id} value={track.id}>
                  {track.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger className="w-full sm:w-52" aria-label="Filter by level">
              <SelectValue placeholder="All levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All levels</SelectItem>
              {activeLevels.map((lvl) => (
                <SelectItem key={lvl.level} value={String(lvl.level)}>
                  Level {lvl.level}: {lvl.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search nodes or topics..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              aria-label="Search roadmap nodes"
            />
          </div>
        </CardContent>
      </Card>

      {/* Master-Detail Split Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        {/* Nodes List */}
        <Card padding="none">
          <CardHeader className="border-b border-border py-4">
            <CardTitle className="text-base">
              {activeTrack?.title ?? "Roadmap"} Milestones
            </CardTitle>
            <CardDescription>
              Showing {filteredNodes.length} of {sortedNodes.length} nodes
            </CardDescription>
          </CardHeader>

          {filteredNodes.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Map className="h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">No roadmap nodes found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Adjust your filters or add a new node to this track.
              </p>
            </CardContent>
          ) : (
            <div className="divide-y divide-border">
              {filteredNodes.map((node) => {
                const Icon = NODE_ICONS[node.iconKey];
                const isSelected = node.id === inspectedNode?.id;
                const globalIndex = sortedNodes.findIndex(
                  (n) => n.id === node.id
                );

                return (
                  <div
                    key={node.id}
                    className={cn(
                      "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                      isSelected ? "bg-muted/60" : "hover:bg-muted/30"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedNodeId(node.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            #{node.step}
                          </span>
                          <p className="truncate text-sm font-medium text-foreground">
                            {node.title}
                          </p>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {node.subtitle} · {node.topics.length} topic
                          {node.topics.length === 1 ? "" : "s"}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="secondary">L{node.level ?? 1}</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={globalIndex <= 0}
                        aria-label={`Move ${node.title} up`}
                        onClick={() => handleMoveNode(node.id, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={globalIndex === sortedNodes.length - 1}
                        aria-label={`Move ${node.title} down`}
                        onClick={() => handleMoveNode(node.id, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Live Node Inspector (same UX as custom roadmaps) */}
        <div className="lg:sticky lg:top-20">
          {inspectedNode ? (
            <NodeInspectorPanel
              node={inspectedNode}
              levels={activeLevels}
              occupiedLevels={occupiedLevels}
              onChange={handleInspectorChange}
              onDelete={handleDeleteNode}
              onClose={() => setInspectedNodeId(null)}
            />
          ) : (
            <Card padding="compact">
              <CardHeader>
                <CardTitle className="text-base">Node Inspector</CardTitle>
                <CardDescription>
                  Select any milestone on the left to edit its icon, level,
                  description, topics, and subtopics.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </div>

      {/* Add Node Dialog (reused from custom roadmaps) */}
      <NodeFormDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        existingNodes={sortedNodes}
        onSubmit={handleAddNode}
      />
    </div>
  );
}
