import { Suspense } from "react";
import { QuestionEditorPage } from "@/features/admin/components/QuestionEditorPage";

export default function AdminNewQuestionPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading question editor...
        </div>
      }
    >
      <QuestionEditorPage mode="create" />
    </Suspense>
  );
}
