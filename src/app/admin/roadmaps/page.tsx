import { AdminSectionEmptyState } from "@/features/admin/components/AdminSectionEmptyState";

export default function AdminRoadmapsPage() {
  return (
    <AdminSectionEmptyState
      title="Roadmaps Management"
      description="Create and edit career roadmap tracks, levels, nodes, and learning resources."
      liveHref="/roadmap"
      liveLabel="Preview Roadmaps"
    />
  );
}
