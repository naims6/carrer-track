"use client";

import { useEffect } from "react";
import { notFound, useParams } from "next/navigation";
import { LogoLoader } from "@/components/LogoLoader";
import {
  useSyncedTopics,
  useSyncedTracks,
} from "@/features/admin/lib/content-store";
import { CareerOverviewPage } from "@/features/interview-prep/components/CareerOverviewPage";
import { TechOverviewPage } from "@/features/interview-prep/components/TechOverviewPage";
import { TechQnAPage } from "@/features/interview-prep/components/TechQnAPage";
import { getSectionQuestionOffset } from "@/features/interview-prep/data";

export function DynamicTrackPage() {
  const { track: trackSlug } = useParams<{ track: string }>();
  const tracks = useSyncedTracks();
  const track = tracks.find((t) => t.id === trackSlug);

  useEffect(() => {
    if (track) {
      document.title = `${track.label} | Career Track`;
    }
  }, [track]);

  if (!track) {
    if (typeof window === "undefined") return <LogoLoader fullScreen />;
    notFound();
  }

  return <CareerOverviewPage track={track} />;
}

export function DynamicTopicPage() {
  const { track: trackSlug, topic: topicSlug } = useParams<{
    track: string;
    topic: string;
  }>();
  const tracks = useSyncedTracks();
  const topics = useSyncedTopics();

  const track = tracks.find((t) => t.id === trackSlug);
  const topic = topics.find(
    (t) => t.slug === topicSlug && t.track === trackSlug
  );

  useEffect(() => {
    if (track && topic) {
      document.title = `${topic.name} | ${track.label} | Career Track`;
    }
  }, [track, topic]);

  if (!track || !topic) {
    if (typeof window === "undefined") return <LogoLoader fullScreen />;
    notFound();
  }

  if (topic.sections && topic.sections.length > 0) {
    return <TechOverviewPage topic={topic} />;
  }

  return (
    <TechQnAPage
      title={`${topic.name} Interview Q&A`}
      breadcrumbLabel={topic.name}
      parents={[{ label: track.label, href: `/${track.id}` }]}
      description={topic.description}
      questions={topic.questions ?? []}
      topicSlug={topic.slug}
    />
  );
}

export function DynamicSectionPage() {
  const {
    track: trackSlug,
    topic: topicSlug,
    section: sectionSlug,
  } = useParams<{
    track: string;
    topic: string;
    section: string;
  }>();
  const tracks = useSyncedTracks();
  const topics = useSyncedTopics();

  const track = tracks.find((t) => t.id === trackSlug);
  const topic = topics.find(
    (t) => t.slug === topicSlug && t.track === trackSlug
  );
  const sections = topic?.sections ?? [];
  const sectionIndex = sections.findIndex((s) => s.slug === sectionSlug);

  const section =
    sectionIndex !== -1 ? sections[sectionIndex] : undefined;

  useEffect(() => {
    if (track && topic && section) {
      document.title = `${section.name} | ${topic.name} | ${track.label} | Career Track`;
    }
  }, [track, topic, section]);

  if (!track || !topic || !section) {
    if (typeof window === "undefined") return <LogoLoader fullScreen />;
    notFound();
  }

  const startNumber = getSectionQuestionOffset(topic, section.slug) + 1;

  return (
    <TechQnAPage
      title={`Section ${sectionIndex + 1}: ${section.name}`}
      breadcrumbLabel={section.name}
      parents={[
        { label: track.label, href: `/${track.id}` },
        { label: topic.name, href: `/${track.id}/${topic.slug}` },
      ]}
      description={section.description}
      questions={section.questions}
      startNumber={startNumber}
      topicSlug={topic.slug}
      sectionSlug={section.slug}
    />
  );
}
