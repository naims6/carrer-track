import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/LogoLoader";
import { DynamicTopicPage } from "@/features/interview-prep/components/DynamicPrepPages";

export const metadata: Metadata = {
  title: "Technology Q&A | Career Track",
};

export default function TopicPage() {
  return (
    <Suspense fallback={<LogoLoader fullScreen />}>
      <DynamicTopicPage />
    </Suspense>
  );
}
