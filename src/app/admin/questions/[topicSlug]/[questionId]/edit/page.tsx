import { Suspense } from "react";
import { QuestionEditorPage } from "@/features/admin/components/QuestionEditorPage";

async function EditQuestionContent({
  params,
}: {
  params: Promise<{ topicSlug: string; questionId: string }>;
}) {
  const { topicSlug, questionId } = await params;
  return (
    <QuestionEditorPage
      mode="edit"
      initialTopicSlug={decodeURIComponent(topicSlug)}
      initialQuestionId={decodeURIComponent(questionId)}
    />
  );
}

export default function AdminEditQuestionPage({
  params,
}: {
  params: Promise<{ topicSlug: string; questionId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading question editor...
        </div>
      }
    >
      <EditQuestionContent params={params} />
    </Suspense>
  );
}
