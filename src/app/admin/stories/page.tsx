import { AdminSectionEmptyState } from "@/features/admin/components/AdminSectionEmptyState";

export default function AdminStoriesPage() {
  return (
    <AdminSectionEmptyState
      title="Stories Management"
      description="Create, edit, publish, and organize engineering stories."
      liveHref="/stories"
      liveLabel="Preview Stories"
    />
  );
}
