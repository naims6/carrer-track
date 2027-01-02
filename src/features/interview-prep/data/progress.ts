import {
  CAREER_TRACKS,
  getTopicsForTrack,
  type CareerTrack,
  type QuestionItem,
  type TechTopic,
} from "./index";

export interface ProgressCounts {
  read: number;
  total: number;
  percentage: number;
}

export interface SectionProgress extends ProgressCounts {
  slug: string;
  name: string;
  href: string;
}

export interface TopicProgress extends ProgressCounts {
  slug: string;
  name: string;
  href: string;
  sections: SectionProgress[];
}

export interface TrackProgress extends ProgressCounts {
  track: CareerTrack;
  href: string;
  topics: TopicProgress[];
}

export interface OverallProgress extends ProgressCounts {
  tracks: TrackProgress[];
}

function toPercentage(read: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((read / total) * 100);
}

function countRead(questions: QuestionItem[], readIds: Set<string>): number {
  let count = 0;
  for (const q of questions) {
    if (readIds.has(q.id)) count += 1;
  }
  return count;
}

export function getTopicProgress(
  topic: TechTopic,
  readIds: Set<string>
): TopicProgress {
  const topicHref = `/${topic.track}/${topic.slug}`;

  if (topic.sections && topic.sections.length > 0) {
    let read = 0;
    let total = 0;
    const sections: SectionProgress[] = topic.sections.map((section) => {
      const sectionTotal = section.questions.length;
      const sectionRead = countRead(section.questions, readIds);
      read += sectionRead;
      total += sectionTotal;
      return {
        slug: section.slug,
        name: section.name,
        href: `${topicHref}/${section.slug}`,
        read: sectionRead,
        total: sectionTotal,
        percentage: toPercentage(sectionRead, sectionTotal),
      };
    });

    return {
      slug: topic.slug,
      name: topic.name,
      href: topicHref,
      read,
      total,
      percentage: toPercentage(read, total),
      sections,
    };
  }

  const questions = topic.questions ?? [];
  const total = questions.length;
  const read = countRead(questions, readIds);

  return {
    slug: topic.slug,
    name: topic.name,
    href: topicHref,
    read,
    total,
    percentage: toPercentage(read, total),
    sections: [],
  };
}

/**
 * Computes overall, per-track, per-topic, and per-section read percentages
 * for the given set of read question IDs.
 */
export function getOverallProgress(
  readIds: Set<string>,
  tracksInput: CareerTrack[] = CAREER_TRACKS,
  topicsInput?: TechTopic[]
): OverallProgress {
  let overallRead = 0;
  let overallTotal = 0;

  const tracks: TrackProgress[] = tracksInput.map((track) => {
    const topics = getTopicsForTrack(track.id, topicsInput).map((topic) =>
      getTopicProgress(topic, readIds)
    );
    const read = topics.reduce((sum, t) => sum + t.read, 0);
    const total = topics.reduce((sum, t) => sum + t.total, 0);
    overallRead += read;
    overallTotal += total;

    return {
      track,
      href: `/${track.id}`,
      read,
      total,
      percentage: toPercentage(read, total),
      topics,
    };
  });

  return {
    read: overallRead,
    total: overallTotal,
    percentage: toPercentage(overallRead, overallTotal),
    tracks,
  };
}
