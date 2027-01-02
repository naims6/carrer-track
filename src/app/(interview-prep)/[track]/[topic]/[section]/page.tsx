import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/LogoLoader";
import { DynamicSectionPage } from "@/features/interview-prep/components/DynamicPrepPages";

export const metadata: Metadata = {
  title: "Section Q&A | Career Track",
};

export default function SectionPage() {
  return (
    <Suspense fallback={<LogoLoader fullScreen />}>
      <DynamicSectionPage />
    </Suspense>
  );
}
