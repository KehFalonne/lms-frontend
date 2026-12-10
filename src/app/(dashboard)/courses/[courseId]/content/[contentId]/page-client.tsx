"use client";

import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

import { ContentViewer } from "@/features/content/components/content-viewer";
import { useContentItem } from "@/features/content/hooks/useContent";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";

export default function ContentItemPageClient({
  courseId,
  contentId,
}: {
  courseId: string;
  contentId: string;
}) {
  const { data, isLoading, isError, refetch } = useContentItem(contentId);
  const item = data?.data;

  return (
    <div>
      <header className="mb-5">
        <nav aria-label="Lesson navigation">
          <Link
            href={`/courses/${courseId}/content`}
            className="text-muted-foreground hover:text-foreground group inline-flex min-h-8 items-center gap-1.5 text-sm transition-colors"
          >
            <span className="bg-primary/50 group-hover:bg-primary h-px w-4 rounded-full transition-colors" />
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            <span>All course content</span>
          </Link>
        </nav>
        <p className="text-primary mt-3 flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
          <BookOpen className="h-3 w-3" aria-hidden />
          Course material
        </p>
      </header>

      {isLoading && <Skeleton className="h-96 w-full" />}
      {isError && <ErrorState onRetry={() => refetch()} />}
      {item && <ContentViewer key={item.id} item={item} offeringId={courseId} />}
    </div>
  );
}
