"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useSyncedTopics,
  useSyncedTracks,
} from "@/features/admin/lib/content-store";
import { getPrevNextForPath } from "@/features/interview-prep/data";

export function PageNav() {
  const pathname = usePathname();
  const syncedTracks = useSyncedTracks();
  const syncedTopics = useSyncedTopics();
  const { prev, next } = getPrevNextForPath(
    pathname,
    syncedTracks,
    syncedTopics
  );

  if (!prev && !next) return null;

  return (
    <nav
      aria-label="Page navigation"
      className="mt-14 pt-6 border-t border-border flex items-center justify-between gap-4"
    >
      <div>
        {prev && (
          <Button
            asChild
            variant="outline"
            className="h-auto rounded-[3px] border-nav-border bg-secondary px-4 py-2 text-[14px] font-normal text-secondary-foreground shadow-none hover:bg-accent hover:text-accent-foreground dark:border-nav-border dark:bg-secondary dark:hover:bg-accent"
          >
            <Link href={prev.href}>
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              <span className="font-bold">Previous</span>
              <span className="hidden sm:inline text-muted-foreground">
                · {prev.label}
              </span>
            </Link>
          </Button>
        )}
      </div>

      <div>
        {next && (
          <Button
            asChild
            variant="outline"
            className="h-auto rounded-[3px] border-nav-border bg-secondary px-4 py-2 text-[14px] font-normal text-secondary-foreground shadow-none hover:bg-accent hover:text-accent-foreground dark:border-nav-border dark:bg-secondary dark:hover:bg-accent"
          >
            <Link href={next.href}>
              <span className="hidden sm:inline text-muted-foreground">
                {next.label} ·
              </span>
              <span className="font-bold">Next</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          </Button>
        )}
      </div>
    </nav>
  );
}
