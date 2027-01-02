export type CareerTrackId = string;

export interface CareerTrack {
  id: CareerTrackId;
  label: string;
  description: string;
}

export type AnswerBlock =
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "code"; code: string };

export interface QuestionItem {
  id: string;
  question: string;
  blocks: AnswerBlock[];
}

export interface TechSection {
  slug: string;
  name: string;
  description: string;
  questions: QuestionItem[];
}

export interface TechTopic {
  slug: string;
  name: string;
  track: CareerTrackId;
  aliases: string[];
  description: string;
  questions?: QuestionItem[];
  sections?: TechSection[];
}

export interface NavPageLink {
  label: string;
  href: string;
}
