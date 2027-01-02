import type { Metadata } from "next";
import { TechQnAPage } from "@/features/interview-prep/components/TechQnAPage";
import { llmsTopic } from "@/features/interview-prep/data";

export const metadata: Metadata = {
  title: "LLMs | AI Engineer | Career Track",
  description: llmsTopic.description,
};

export default function AiEngineerLlmsPage() {
  return (
    <TechQnAPage
      title={`${llmsTopic.name} Interview Q&A`}
      breadcrumbLabel={llmsTopic.name}
      parents={[{ label: "AI Engineer", href: "/ai-engineer" }]}
      description={llmsTopic.description}
      questions={llmsTopic.questions ?? []}
      topicSlug={llmsTopic.slug}
    />
  );
}
