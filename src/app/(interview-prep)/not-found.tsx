import Link from "next/link";
import { BookOpen, Home } from "lucide-react";
import { GoBackButton, NotFoundPath } from "@/components/NotFoundControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function InterviewPrepNotFound() {
  return (
    <div className="py-10 sm:py-16 w-full mx-auto">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">404</Badge>
        <NotFoundPath />
      </div>

      <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-foreground">
        Topic or section not found
      </h1>

      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        This career track, technology, or section doesn&apos;t exist or may have
        been removed.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href="/interview-questions">
            <BookOpen className="size-4" />
            All Interview Tracks
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">
            <Home className="size-4" />
            Back to Home
          </Link>
        </Button>
        <GoBackButton />
      </div>
    </div>
  );
}
