import { htmlTopic } from "./fullstack/html";
import { cssTopic } from "./fullstack/css";
import { javascriptTopic } from "./fullstack/javascript";
import { dockerTopic } from "./devops/docker";
import { llmsTopic } from "./ai-engineer/llms";
import {
  CareerTrack,
  CareerTrackId,
  NavPageLink,
  TechSection,
  TechTopic,
} from "./types";

export type {
  AnswerBlock,
  CareerTrack,
  CareerTrackId,
  NavPageLink,
  QuestionItem,
  TechSection,
  TechTopic,
} from "./types";
export { htmlTopic } from "./fullstack/html";
export { cssTopic } from "./fullstack/css";
export { javascriptTopic } from "./fullstack/javascript";
export { dockerTopic } from "./devops/docker";
export { llmsTopic } from "./ai-engineer/llms";

export const CAREER_TRACKS: CareerTrack[] = [
  {
    id: "fullstack",
    label: "Full Stack",
    description:
      "Interview preparation questions for Full Stack development covering HTML, CSS, and JavaScript.",
  },
  {
    id: "devops",
    label: "DevOps",
    description:
      "Interview preparation questions for DevOps engineering covering containers and infrastructure.",
  },
  {
    id: "ai-engineer",
    label: "AI Engineer",
    description:
      "Interview preparation questions for AI Engineering covering Large Language Models and RAG.",
  },
];

export const TECH_TOPICS: TechTopic[] = [
  htmlTopic,
  cssTopic,
  javascriptTopic,
  dockerTopic,
  llmsTopic,
];

export function getTrackById(
  id: CareerTrackId,
  tracks: CareerTrack[] = CAREER_TRACKS
): CareerTrack {
  return (
    tracks.find((track) => track.id === id) ??
    tracks[0] ?? {
      id,
      label: id,
      description: "",
    }
  );
}

export function getTopicsForTrack(
  track: CareerTrackId,
  topics: TechTopic[] = TECH_TOPICS
): TechTopic[] {
  return topics.filter((topic) => topic.track === track);
}

export function getSectionBySlug(
  topic: TechTopic,
  sectionSlug: string
): TechSection | undefined {
  return topic.sections?.find((section) => section.slug === sectionSlug);
}

export function getTopicQuestionCount(topic: TechTopic): number {
  if (topic.sections) {
    return topic.sections.reduce(
      (total, section) => total + section.questions.length,
      0
    );
  }
  return topic.questions?.length ?? 0;
}

export function getTrackForPath(
  pathname: string,
  tracks: CareerTrack[] = CAREER_TRACKS
): CareerTrackId {
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  if (firstSegment) {
    const matched = tracks.find((t) => t.id === firstSegment);
    if (matched) return matched.id;
    return firstSegment;
  }
  return tracks[0]?.id ?? "fullstack";
}

export function getOrderedPagesForTrack(
  trackId: CareerTrackId,
  tracks: CareerTrack[] = CAREER_TRACKS,
  allTopics: TechTopic[] = TECH_TOPICS
): NavPageLink[] {
  const track = getTrackById(trackId, tracks);
  const pages: NavPageLink[] = [{ label: track.label, href: `/${track.id}` }];
  const topics = getTopicsForTrack(trackId, allTopics);

  for (const topic of topics) {
    const topicHref = `/${trackId}/${topic.slug}`;
    pages.push({ label: topic.name, href: topicHref });
    if (topic.sections) {
      for (const section of topic.sections) {
        pages.push({
          label: section.name,
          href: `${topicHref}/${section.slug}`,
        });
      }
    }
  }

  return pages;
}

export function getSectionQuestionOffset(
  topic: TechTopic,
  sectionSlug: string
): number {
  const sections = topic.sections ?? [];
  let offset = 0;
  for (const section of sections) {
    if (section.slug === sectionSlug) break;
    offset += section.questions.length;
  }
  return offset;
}

export function stripQuestionPrefix(question: string): string {
  return question.replace(/^(?:Q?\d+\.\s*)/i, "");
}

export function getPrevNextForPath(
  pathname: string,
  tracks: CareerTrack[] = CAREER_TRACKS,
  allTopics: TechTopic[] = TECH_TOPICS
): { prev?: NavPageLink; next?: NavPageLink } {
  const track = getTrackForPath(pathname, tracks);
  const pages = getOrderedPagesForTrack(track, tracks, allTopics);
  const index = pages.findIndex((page) => page.href === pathname);
  if (index === -1) return {};
  return {
    prev: index > 0 ? pages[index - 1] : undefined,
    next: index < pages.length - 1 ? pages[index + 1] : undefined,
  };
}
