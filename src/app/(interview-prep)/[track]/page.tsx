import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/LogoLoader";
import { DynamicTrackPage } from "@/features/interview-prep/components/DynamicPrepPages";

export const metadata: Metadata = {
  title: "Career Track | Interview Q&A",
};

export default function TrackPage() {
  return (
    <Suspense fallback={<LogoLoader fullScreen />}>
      <DynamicTrackPage />
    </Suspense>
  );
}
