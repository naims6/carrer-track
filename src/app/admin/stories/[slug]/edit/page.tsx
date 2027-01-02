import { Suspense } from "react";
import { StoryEditorPage } from "@/features/admin/components/StoryEditorPage";

async function EditStoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <StoryEditorPage mode="edit" initialSlug={decodeURIComponent(slug)} />;
}

export default function AdminEditStoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading story editor...
        </div>
      }
    >
      <EditStoryContent params={params} />
    </Suspense>
  );
}
