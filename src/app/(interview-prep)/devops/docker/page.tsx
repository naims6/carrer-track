import type { Metadata } from "next";
import { TechQnAPage } from "@/features/interview-prep/components/TechQnAPage";
import { dockerTopic } from "@/features/interview-prep/data";

export const metadata: Metadata = {
  title: "Docker | DevOps | Career Track",
  description: dockerTopic.description,
};

export default function DevOpsDockerPage() {
  return (
    <TechQnAPage
      title={`${dockerTopic.name} Interview Q&A`}
      breadcrumbLabel={dockerTopic.name}
      parents={[{ label: "DevOps", href: "/devops" }]}
      description={dockerTopic.description}
      questions={dockerTopic.questions ?? []}
      topicSlug={dockerTopic.slug}
    />
  );
}
