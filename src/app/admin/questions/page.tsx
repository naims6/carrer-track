import { AdminSectionEmptyState } from "@/features/admin/components/AdminSectionEmptyState";

export default function AdminQuestionsPage() {
  return (
    <AdminSectionEmptyState
      title="Interview Questions Management"
      description="Manage interview prep questions, topics, code blocks, and difficulty tags across tracks."
      liveHref="/fullstack"
      liveLabel="Preview Interview Prep"
    />
  );
}
