"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSyncedRoadmaps } from "@/features/admin/lib/content-store";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  useCustomRoadmaps,
  type NodePlacement,
} from "@/features/roadmap/context/CustomRoadmapsContext";
import { useRoadmapProgress } from "@/features/roadmap/context/RoadmapProgressContext";
import {
  getLevelLockState,
  getNodeLevel,
  getNodeLockState,
  getNodesForLevel,
  getTrackLevels,
  getTrackProgress,
  type RoadmapAccent,
  type RoadmapNode,
  type RoadmapTrack,
  type RoadmapTrackId,
} from "@/features/roadmap/data";
import { TRACK_ACCENT_META } from "@/features/roadmap/lib/node-theme";
import { cn } from "@/lib/utils";
import { RoadmapLevelView } from "./levels-mode/RoadmapLevelView";
import { NodeInspectorPanel } from "./NodeInspectorPanel";

const STACK_STORAGE_KEY = "career-track:roadmap-stacks:v1";
const STACK_CHANGE_EVENT = "career-track:stacks-changed";

function subscribeStackSelections(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STACK_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STACK_CHANGE_EVENT, callback);
  };
}

function getStackSelectionsSnapshot(): string {
  try {
    return window.localStorage.getItem(STACK_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getServerStackSelectionsSnapshot(): string {
  return "{}";
}

const ACCENT_OPTIONS: { value: RoadmapAccent; label: string }[] = [
  { value: "sky", label: "Sky" },
  { value: "violet", label: "Violet" },
  { value: "amber", label: "Amber" },
];

interface RoadmapWorkspaceProps {
  trackId?: RoadmapTrackId;
  customTrackId?: string;
  initialLevel?: number;
}

export function RoadmapWorkspace({
  trackId,
  customTrackId,
  initialLevel,
}: RoadmapWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();
  const {
    isTopicLearned,
    getNodeProgress,
    isNodeLearned,
    toggleTopic,
    toggleNode,
    setNodesLearned,
    resetTrackProgress,
  } = useRoadmapProgress();
  const {
    customRoadmaps,
    isLoaded,
    getCustomRoadmap,
    createRoadmap,
    updateRoadmap,
    deleteRoadmap,
    addNode,
    updateNode,
    deleteNode,
    addLevel,
    updateLevel,
    deleteLevel,
    reorderLevel,
  } = useCustomRoadmaps();

  const isCustomMode = Boolean(customTrackId);
  const [isEditMode, setIsEditMode] = useState(
    () => isCustomMode && searchParams.get("edit") === "true"
  );
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null);
  const [autoFocusNodeId, setAutoFocusNodeId] = useState<string | null>(null);
  const [accentPopoverOpen, setAccentPopoverOpen] = useState(false);
  const [confirmDeleteRoadmap, setConfirmDeleteRoadmap] = useState(false);
  const rawStackSelections = useSyncExternalStore(
    subscribeStackSelections,
    getStackSelectionsSnapshot,
    getServerStackSelectionsSnapshot
  );
  const stackSelectionsByTrack: Record<string, Record<string, string>> = (() => {
    try {
      const parsed = JSON.parse(rawStackSelections);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  })();
  const accentPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accentPopoverOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accentPopoverRef.current &&
        !accentPopoverRef.current.contains(e.target as Node)
      ) {
        setAccentPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [accentPopoverOpen]);

  const customTrack = customTrackId ? getCustomRoadmap(customTrackId) : undefined;
  const syncedRoadmaps = useSyncedRoadmaps();
  const track: RoadmapTrack | undefined = isCustomMode
    ? customTrack
    : trackId
      ? syncedRoadmaps.find((t) => t.id === trackId) ?? syncedRoadmaps[0]
      : undefined;

  if (isCustomMode && !isLoaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Loading roadmap...
      </div>
    );
  }

  if (!track) {
    return (
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <AppHeader
          leadingSlot={
            <Button
              asChild
              variant="ghost"
              size="icon-sm"
              aria-label="All roadmaps"
            >
              <Link href="/roadmap">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
          }
        />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-xl font-semibold">Roadmap not found</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            This custom roadmap does not exist or belongs to another account.
          </p>
          <Button asChild size="sm">
            <Link href="/roadmap">Back to Roadmaps</Link>
          </Button>
        </main>
      </div>
    );
  }

  const accent = TRACK_ACCENT_META[track.accent];
  const activeStackSelections = stackSelectionsByTrack[track.id] ?? {};
  const handleSelectStackOption = (choiceGroupId: string, optionId: string) => {
    const next = {
      ...stackSelectionsByTrack,
      [track.id]: {
        ...(stackSelectionsByTrack[track.id] ?? {}),
        [choiceGroupId]: optionId,
      },
    };
    try {
      window.localStorage.setItem(STACK_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STACK_CHANGE_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  };
  const progress = getTrackProgress(
    track,
    isNodeLearned,
    activeStackSelections
  );
  const allTracks: RoadmapTrack[] = [...customRoadmaps, ...syncedRoadmaps];

  const trackLevels = getTrackLevels(track);
  const queryLevel = Number(searchParams.get("level"));
  const resolvedLevel =
    initialLevel ??
    (Number.isFinite(queryLevel) && queryLevel > 0 ? queryLevel : 1);
  const activeLevel =
    trackLevels.find((l) => l.level === resolvedLevel)?.level ??
    trackLevels[0]?.level ??
    1;

  const handleSelectLevel = (levelNumber: number) => {
    if (!isCustomMode && trackId) {
      router.push(`/roadmap/${trackId}/level/${levelNumber}`);
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("level", String(levelNumber));
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleToggleNode = (node: RoadmapNode) => {
    if (!isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    const lock = getNodeLockState(
      track,
      node,
      getNodeProgress,
      activeStackSelections
    );
    if (lock.isLocked) return;
    if (isNodeLearned(node) && lock.hasLaterProgress) return;
    toggleNode(node);
  };

  const handleToggleTopic = (nodeId: string, topic: string) => {
    if (!isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    const targetNode = track.nodes.find((n) => n.id === nodeId);
    if (targetNode) {
      const lock = getNodeLockState(
        track,
        targetNode,
        getNodeProgress,
        activeStackSelections
      );
      if (lock.isLocked) return;
      if (
        isTopicLearned(nodeId, topic) &&
        isNodeLearned(targetNode) &&
        lock.hasLaterProgress
      ) {
        return;
      }
    }
    toggleTopic(nodeId, topic);
  };

  const handleSetLevelComplete = (levelNumber: number, complete: boolean) => {
    if (!isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    const lock = getLevelLockState(
      track,
      levelNumber,
      getNodeProgress,
      activeStackSelections
    );
    if (lock.isLocked) return;
    if (!complete && lock.hasLaterProgress) return;
    const nodes = getNodesForLevel(track, levelNumber, activeStackSelections);
    setNodesLearned(nodes, complete);
  };

  const inspectedNode =
    isCustomMode && isEditMode && inspectedNodeId
      ? track.nodes.find((n) => n.id === inspectedNodeId) ?? null
      : null;

  const setEditModeActive = (next: boolean) => {
    if (next && !isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    setIsEditMode(next);
    setConfirmDeleteRoadmap(false);
    setAccentPopoverOpen(false);
    if (!next) {
      setInspectedNodeId(null);
      setAutoFocusNodeId(null);
      if (customTrack && !customTrack.title.trim()) {
        updateRoadmap(customTrack.id, { title: "Untitled Roadmap" });
      }
    }
  };

  const handleCreateQuickStep = (
    placement: NodePlacement = { mode: "end" },
    levelNumber?: number
  ) => {
    if (!isAuthenticated) {
      router.push("/login?reason=auth-required");
      return;
    }
    if (!customTrack) return;
    const targetLevel = levelNumber ?? 1;
    if (customTrack.nodes.some((n) => getNodeLevel(n) === targetLevel)) {
      return;
    }
    if (!isEditMode) setIsEditMode(true);
    const created = addNode(
      customTrack.id,
      {
        title: `Step ${customTrack.nodes.length + 1}`,
        subtitle: "",
        description: "",
        iconKey: "code",
        topics: [],
        ...(levelNumber !== undefined ? { level: levelNumber } : {}),
      },
      placement
    );
    if (created) {
      setInspectedNodeId(created.id);
      setAutoFocusNodeId(created.id);
    }
  };

  const handleDeleteNode = (node: RoadmapNode) => {
    if (!customTrack) return;
    deleteNode(customTrack.id, node.id);
    if (inspectedNodeId === node.id) {
      setInspectedNodeId(null);
    }
  };

  const handleDeleteRoadmap = () => {
    if (!customTrack) return;
    deleteRoadmap(customTrack.id);
    router.push("/roadmap");
  };

  const handleCloneTemplate = (template: RoadmapTrack) => {
    const created = createRoadmap({
      title: `${template.title} (Custom)`,
      accent: template.accent,
      template,
    });
    if (created) {
      router.push(`/roadmap/custom/${created.id}?edit=true`);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <AppHeader
        leadingSlot={
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            aria-label="All roadmaps"
          >
            <Link href="/roadmap">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      {/* Contained compact toolbar */}
      <div className="border-b border-border bg-card/50 px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            {/* Inline Title + Accent Swatch in Edit Mode, or Track Dropdown in Learn Mode */}
            {isCustomMode && isEditMode && customTrack ? (
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
                <div className="relative" ref={accentPopoverRef}>
                  <button
                    type="button"
                    aria-label="Change roadmap accent color"
                    title="Change accent color"
                    onClick={() => setAccentPopoverOpen((prev) => !prev)}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-card transition-colors hover:border-foreground/30"
                  >
                    <span
                      className={cn("h-3 w-3 rounded-full", accent.dotClass)}
                    />
                  </button>
                  {accentPopoverOpen && (
                    <div className="absolute top-10 left-0 z-50 flex items-center gap-1.5 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                      {ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          title={opt.label}
                          aria-label={`Set accent ${opt.label}`}
                          onClick={() => {
                            updateRoadmap(customTrack.id, {
                              accent: opt.value,
                            });
                            setAccentPopoverOpen(false);
                          }}
                          className={cn(
                            "flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-transform hover:scale-105",
                            customTrack.accent === opt.value
                              ? "border-foreground bg-muted"
                              : "border-transparent hover:bg-muted/60"
                          )}
                        >
                          <span
                            className={cn(
                              "h-3 w-3 rounded-full",
                              TRACK_ACCENT_META[opt.value].dotClass
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <Input
                  value={customTrack.title}
                  onChange={(e) =>
                    updateRoadmap(customTrack.id, { title: e.target.value })
                  }
                  onBlur={() => {
                    if (!customTrack.title.trim()) {
                      updateRoadmap(customTrack.id, {
                        title: "Untitled Roadmap",
                      });
                    }
                  }}
                  placeholder="Roadmap name..."
                  maxLength={60}
                  aria-label="Roadmap title"
                  className="h-9 min-w-[140px] flex-1 rounded-xl border-border/80 bg-background px-3 text-sm font-semibold sm:w-56 sm:flex-none"
                />
              </div>
            ) : (
              <Select
                value={track.id}
                onValueChange={(nextId) => {
                  const target = allTracks.find((t) => t.id === nextId);
                  if (!target) return;
                  const href = target.isCustom
                    ? `/roadmap/custom/${target.id}?level=1`
                    : `/roadmap/${target.id}/level/1`;
                  router.push(href);
                }}
              >
                <SelectTrigger
                  aria-label="Select career track"
                  className="h-9 min-w-[165px] flex-1 cursor-pointer rounded-xl border-border bg-card px-3 text-xs font-medium shadow-xs sm:w-52 sm:flex-none dark:bg-card dark:hover:bg-accent/40"
                >
                  <SelectValue>
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          accent.dotClass
                        )}
                      />
                      <span className="truncate font-semibold text-foreground">
                        {track.title}
                      </span>
                    </span>
                  </SelectValue>
                </SelectTrigger>

                <SelectContent
                  position="popper"
                  className="min-w-[220px] rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
                >
                  {customRoadmaps.length > 0 && (
                    <SelectGroup className="mb-1 border-b border-border/70 pb-1">
                      <SelectLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Custom Roadmaps
                      </SelectLabel>
                      {customRoadmaps.map((item) => {
                        const itemProgress = getTrackProgress(
                          item,
                          isNodeLearned
                        );
                        return (
                          <SelectItem
                            key={item.id}
                            value={item.id}
                            className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5"
                          >
                            <div className="flex w-full items-center justify-between gap-3">
                              <span className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "h-2 w-2 shrink-0 rounded-full",
                                    TRACK_ACCENT_META[item.accent].dotClass
                                  )}
                                />
                                <span className="truncate font-medium text-foreground">
                                  {item.title}
                                </span>
                              </span>
                              <span className="text-[11px] tabular-nums text-muted-foreground">
                                {itemProgress.percentage}%
                              </span>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectGroup>
                  )}

                  <SelectGroup>
                    <SelectLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Career Tracks
                    </SelectLabel>
                    {syncedRoadmaps.map((item) => {
                      const itemProgress = getTrackProgress(
                        item,
                        isNodeLearned
                      );
                      return (
                        <SelectItem
                          key={item.id}
                          value={item.id}
                          className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5"
                        >
                          <div className="flex w-full items-center justify-between gap-3">
                            <span className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "h-2 w-2 shrink-0 rounded-full",
                                  TRACK_ACCENT_META[item.accent].dotClass
                                )}
                              />
                              <span className="font-medium text-foreground">
                                {item.title}
                              </span>
                            </span>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              {itemProgress.percentage}%
                            </span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
            {isCustomMode && (
              <div className="flex items-center gap-1.5">
                {isEditMode ? (
                  <>
                    {!getNodesForLevel(
                      track,
                      activeLevel,
                      activeStackSelections
                    ).length && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          handleCreateQuickStep({ mode: "end" }, activeLevel)
                        }
                        className="h-7 cursor-pointer px-2.5 text-xs"
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Add Step
                      </Button>
                    )}

                    {!confirmDeleteRoadmap ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Delete roadmap"
                        onClick={() => setConfirmDeleteRoadmap(true)}
                        className="h-7 w-7 cursor-pointer text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <div className="flex items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-xs">
                        <span className="font-medium text-destructive">
                          Delete?
                        </span>
                        <button
                          type="button"
                          onClick={handleDeleteRoadmap}
                          className="cursor-pointer px-1 font-semibold text-destructive hover:underline"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRoadmap(false)}
                          className="cursor-pointer px-1 text-muted-foreground hover:text-foreground"
                        >
                          No
                        </button>
                      </div>
                    )}

                    <Button
                      type="button"
                      size="xs"
                      onClick={() => setEditModeActive(false)}
                      className="h-7 cursor-pointer px-2.5 text-xs"
                    >
                      <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      Done
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setEditModeActive(true)}
                    className="h-7 cursor-pointer px-2.5 text-xs"
                  >
                    <Pencil className="mr-1.5 h-3 w-3" aria-hidden="true" />
                    Edit Roadmap
                  </Button>
                )}
              </div>
            )}

            {!isEditMode && (
              <>
                <span className="hidden text-xs text-muted-foreground lg:inline">
                  Updated {track.lastUpdated}
                </span>

                <div className="flex flex-1 items-center gap-2.5 md:flex-none">
                  <Progress
                    value={progress.percentage}
                    className="h-1.5 flex-1 md:w-28 md:flex-none"
                    indicatorClassName={accent.progressClass}
                  />
                  <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                    {progress.completed}/{progress.total}
                  </span>
                </div>

                {isAuthenticated && progress.completed > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => resetTrackProgress(track)}
                    className="h-7 cursor-pointer px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                    Reset
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Full-space canvas + optional docked right Inspector */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative min-w-0 flex-1 overflow-hidden">
          {isCustomMode && track.nodes.length === 0 ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-5 px-4 text-center">
              <div className="w-full max-w-md rounded-2xl border border-dashed border-border bg-card/80 px-6 py-8 shadow-xs">
                <h2 className="text-base font-semibold">
                  Start building &ldquo;{track.title || "Untitled Roadmap"}&rdquo;
                </h2>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Add your first step to start mapping technologies and topics,
                  or clone a starter track to customize.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleCreateQuickStep({ mode: "end" }, 1)}
                  className="mt-4 cursor-pointer"
                >
                  <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Add First Step
                </Button>

                <div className="mt-6 border-t border-border/70 pt-4">
                  <p className="mb-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3 w-3" />
                    Or start from a template
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {syncedRoadmaps.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleCloneTemplate(tpl)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-muted/50"
                      >
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            TRACK_ACCENT_META[tpl.accent].dotClass
                          )}
                        />
                        {tpl.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <RoadmapLevelView
              track={track}
              activeLevel={activeLevel}
              onSelectLevel={handleSelectLevel}
              getNodeProgress={getNodeProgress}
              isTopicLearned={isTopicLearned}
              onToggleTopic={handleToggleTopic}
              onToggleNode={handleToggleNode}
              onSetLevelComplete={handleSetLevelComplete}
              isEditMode={isCustomMode && isEditMode}
              selectedNodeId={inspectedNode?.id ?? null}
              stackSelections={activeStackSelections}
              onSelectStackOption={handleSelectStackOption}
              onSelectNode={(node) => {
                setAutoFocusNodeId(null);
                setInspectedNodeId(node.id);
              }}
              onUpdateNode={
                customTrack
                  ? (nodeId, patch) => updateNode(customTrack.id, nodeId, patch)
                  : undefined
              }
              onDeleteNode={isCustomMode ? handleDeleteNode : undefined}
              onAddStepInLevel={(lvlNum) =>
                handleCreateQuickStep({ mode: "end" }, lvlNum)
              }
              onAddLevel={
                customTrack
                  ? () => {
                      const created = addLevel(customTrack.id);
                      if (created) handleSelectLevel(created.level);
                    }
                  : undefined
              }
              onUpdateLevel={
                customTrack
                  ? (lvlNum, patch) => updateLevel(customTrack.id, lvlNum, patch)
                  : undefined
              }
              onDeleteLevel={
                customTrack
                  ? (lvlNum) => {
                      deleteLevel(customTrack.id, lvlNum);
                      if (activeLevel === lvlNum && lvlNum > 1) {
                        handleSelectLevel(lvlNum - 1);
                      }
                    }
                  : undefined
              }
              onReorderLevel={
                customTrack
                  ? (lvlNum, dir) => reorderLevel(customTrack.id, lvlNum, dir)
                  : undefined
              }
            />
          )}
        </div>

        {isCustomMode && isEditMode && customTrack && inspectedNode && (
          <NodeInspectorPanel
            key={inspectedNode.id}
            node={inspectedNode}
            levels={trackLevels}
            occupiedLevels={track.nodes.map((n) => getNodeLevel(n))}
            autoFocusTitle={autoFocusNodeId === inspectedNode.id}
            onChange={(nodeId, patch) =>
              updateNode(customTrack.id, nodeId, patch)
            }
            onDelete={handleDeleteNode}
            onClose={() => {
              setInspectedNodeId(null);
              setAutoFocusNodeId(null);
            }}
          />
        )}
      </main>
    </div>
  );
}
