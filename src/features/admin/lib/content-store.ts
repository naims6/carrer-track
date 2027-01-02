import { TECH_TOPICS, type TechTopic } from "@/features/interview-prep/data";
import { ROADMAP_TRACKS, type RoadmapTrack } from "@/features/roadmap/data";
import { TECH_STORIES } from "@/features/stories/data/seed";
import type { TechStory } from "@/features/stories/data/types";

const ROADMAPS_STORAGE_KEY = "interview_qna_admin_roadmaps";
const TOPICS_STORAGE_KEY = "interview_qna_admin_topics";
const STORIES_STORAGE_KEY = "interview_qna_admin_stories";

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

function writeStore<T>(key: string, data: T[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(data));
}

function resetStore<T>(key: string, seed: T[]): T[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(key);
  }
  return seed;
}

export function getAdminRoadmaps(): RoadmapTrack[] {
  return readOrSeed<RoadmapTrack>(ROADMAPS_STORAGE_KEY, ROADMAP_TRACKS);
}

export function saveAdminRoadmaps(tracks: RoadmapTrack[]): void {
  writeStore(ROADMAPS_STORAGE_KEY, tracks);
}

export function resetAdminRoadmaps(): RoadmapTrack[] {
  return resetStore(ROADMAPS_STORAGE_KEY, ROADMAP_TRACKS);
}

export function getAdminTopics(): TechTopic[] {
  return readOrSeed<TechTopic>(TOPICS_STORAGE_KEY, TECH_TOPICS);
}

export function saveAdminTopics(topics: TechTopic[]): void {
  writeStore(TOPICS_STORAGE_KEY, topics);
}

export function resetAdminTopics(): TechTopic[] {
  return resetStore(TOPICS_STORAGE_KEY, TECH_TOPICS);
}

export function getAdminStories(): TechStory[] {
  return readOrSeed<TechStory>(STORIES_STORAGE_KEY, TECH_STORIES);
}

export function saveAdminStories(stories: TechStory[]): void {
  writeStore(STORIES_STORAGE_KEY, stories);
}

export function resetAdminStories(): TechStory[] {
  return resetStore(STORIES_STORAGE_KEY, TECH_STORIES);
}
