import { useSyncExternalStore } from "react";
import {
  CAREER_TRACKS,
  TECH_TOPICS,
  type CareerTrack,
  type TechTopic,
} from "@/features/interview-prep/data";
import { ROADMAP_TRACKS, type RoadmapTrack } from "@/features/roadmap/data";
import { TECH_STORIES } from "@/features/stories/data/seed";
import type { TechStory } from "@/features/stories/data/types";

const ROADMAPS_STORAGE_KEY = "interview_qna_admin_roadmaps";
const TRACKS_STORAGE_KEY = "interview_qna_admin_tracks";
const TOPICS_STORAGE_KEY = "interview_qna_admin_topics";
const STORIES_STORAGE_KEY = "interview_qna_admin_stories";

const ROADMAPS_EVENT = "interview_qna:admin_roadmaps_changed";
const TRACKS_EVENT = "interview_qna:admin_tracks_changed";
const TOPICS_EVENT = "interview_qna:admin_topics_changed";
const STORIES_EVENT = "interview_qna:admin_stories_changed";

function readOrSeed<T>(key: string, seed: T[]): T[] {
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return seed;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : seed;
  } catch {
    return seed;
  }
}

function writeStore<T>(key: string, eventName: string, data: T[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event(eventName));
}

function resetStore<T>(key: string, eventName: string, seed: T[]): T[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new Event(eventName));
  }
  return seed;
}

export function getAdminRoadmaps(): RoadmapTrack[] {
  return readOrSeed<RoadmapTrack>(ROADMAPS_STORAGE_KEY, ROADMAP_TRACKS);
}

export function saveAdminRoadmaps(tracks: RoadmapTrack[]): void {
  writeStore(ROADMAPS_STORAGE_KEY, ROADMAPS_EVENT, tracks);
}

export function resetAdminRoadmaps(): RoadmapTrack[] {
  return resetStore(ROADMAPS_STORAGE_KEY, ROADMAPS_EVENT, ROADMAP_TRACKS);
}

export function getAdminTracks(): CareerTrack[] {
  return readOrSeed<CareerTrack>(TRACKS_STORAGE_KEY, CAREER_TRACKS);
}

export function saveAdminTracks(tracks: CareerTrack[]): void {
  writeStore(TRACKS_STORAGE_KEY, TRACKS_EVENT, tracks);
}

export function resetAdminTracks(): CareerTrack[] {
  return resetStore(TRACKS_STORAGE_KEY, TRACKS_EVENT, CAREER_TRACKS);
}

export function getAdminTopics(): TechTopic[] {
  return readOrSeed<TechTopic>(TOPICS_STORAGE_KEY, TECH_TOPICS);
}

export function saveAdminTopics(topics: TechTopic[]): void {
  writeStore(TOPICS_STORAGE_KEY, TOPICS_EVENT, topics);
}

export function resetAdminTopics(): TechTopic[] {
  return resetStore(TOPICS_STORAGE_KEY, TOPICS_EVENT, TECH_TOPICS);
}

export function getAdminStories(): TechStory[] {
  return readOrSeed<TechStory>(STORIES_STORAGE_KEY, TECH_STORIES);
}

export function saveAdminStories(stories: TechStory[]): void {
  writeStore(STORIES_STORAGE_KEY, STORIES_EVENT, stories);
}

export function resetAdminStories(): TechStory[] {
  return resetStore(STORIES_STORAGE_KEY, STORIES_EVENT, TECH_STORIES);
}

const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

function getCachedSnapshot<T>(key: string, seed: T[]): T[] {
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value as T[];
    }
    if (!raw) {
      snapshotCache.set(key, { raw: null, value: seed });
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    const value = Array.isArray(parsed) ? (parsed as T[]) : seed;
    snapshotCache.set(key, { raw, value });
    return value;
  } catch {
    return seed;
  }
}

function useSyncedAdminStore<T>(
  seed: T[],
  _getter: () => T[],
  storageKey: string,
  eventName: string
): T[] {
  return useSyncExternalStore(
    (onStoreChange) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === storageKey) onStoreChange();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener(eventName, onStoreChange);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(eventName, onStoreChange);
      };
    },
    () => getCachedSnapshot(storageKey, seed),
    () => seed
  );
}

export function useSyncedRoadmaps(): RoadmapTrack[] {
  return useSyncedAdminStore(
    ROADMAP_TRACKS,
    getAdminRoadmaps,
    ROADMAPS_STORAGE_KEY,
    ROADMAPS_EVENT
  );
}

export function useSyncedTracks(): CareerTrack[] {
  return useSyncedAdminStore(
    CAREER_TRACKS,
    getAdminTracks,
    TRACKS_STORAGE_KEY,
    TRACKS_EVENT
  );
}

export function useSyncedTopics(): TechTopic[] {
  return useSyncedAdminStore(
    TECH_TOPICS,
    getAdminTopics,
    TOPICS_STORAGE_KEY,
    TOPICS_EVENT
  );
}

export function useSyncedStories(): TechStory[] {
  return useSyncedAdminStore(
    TECH_STORIES,
    getAdminStories,
    STORIES_STORAGE_KEY,
    STORIES_EVENT
  );
}
