"use client";

import Link from "next/link";
import { useSyncedTopics } from "@/features/admin/lib/content-store";
import { Breadcrumb } from "@/features/interview-prep/components/Breadcrumb";
import {
  CareerTrack,
  getTopicQuestionCount,
  getTopicsForTrack,
} from "@/features/interview-prep/data";

interface CareerOverviewPageProps {
  track: CareerTrack;
}

export function CareerOverviewPage({ track }: CareerOverviewPageProps) {
  const allTopics = useSyncedTopics();
  const topics = getTopicsForTrack(track.id, allTopics);

  return (
    <article>
      <Breadcrumb
        parents={[{ label: "Interview Questions", href: "/interview-questions" }]}
        currentLabel={track.label}
        rightText={`${topics.length} ${
          topics.length === 1 ? "Technology" : "Technologies"
        }`}
      />

      <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground mb-4">
        {track.label} Interview Q&amp;A
      </h1>

      <p className="text-[16px] leading-[1.65] text-foreground mb-8">
        {track.description}
      </p>

      <h2 className="font-serif text-[22px] font-bold text-foreground mb-4">
        Technologies
      </h2>

      <ul className="list-disc pl-6 space-y-2.5 text-[16px] leading-[1.6] text-foreground">
        {topics.map((topic) => {
          const count = getTopicQuestionCount(topic);
          return (
            <li key={topic.slug}>
              <Link
                href={`/${track.id}/${topic.slug}`}
                className="text-primary hover:text-primary-hover hover:underline font-bold"
              >
                {topic.name}
              </Link>{" "}
              <span className="text-muted-foreground">
                — {count}{" "}
                {count === 1 ? "interview question" : "interview questions"}
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
