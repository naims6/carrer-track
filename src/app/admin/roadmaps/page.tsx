import { Suspense } from "react";
import { RoadmapsManagementWorkspace } from "@/features/admin/components/RoadmapsManagementWorkspace";

export default function AdminRoadmapsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading roadmaps editor...
        </div>
      }
    >
      <RoadmapsManagementWorkspace />
    </Suspense>
  );
}
