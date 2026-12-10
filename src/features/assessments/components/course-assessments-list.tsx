"use client";
import Link from "next/link";
import {
  ChevronRight,
  ClipboardCheck,
  FileQuestion,
  Send,
  SquarePen,
  Timer,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { AssessmentFormDialog } from "@/features/assessments/components/assessment-form-dialog";
import { useCourseAssessments } from "@/features/assessments/hooks/useAssessments";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const STATUS_TONE: Record<string, string> = {
  PUBLISHED: "bg-success/10 text-success ring-success/20",
  DRAFT: "bg-warning/10 text-warning ring-warning/25",
  CLOSED: "bg-muted text-muted-foreground",
  ARCHIVED: "bg-muted text-muted-foreground",
};

export function CourseAssessmentsList({
  courseId,
  basePath,
}: {
  courseId: string;
  basePath: string;
}) {
  const { data, isLoading, isError, error, refetch } = useCourseAssessments(courseId);
  const items = data?.data ?? [];

  const publishedCount = items.filter((a) => a.status === "PUBLISHED").length;
  const draftCount = items.filter((a) => a.status === "DRAFT").length;
  const caCount = items.filter((a) => a.isCodeGated).length;

  return (
    <div>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
            <span aria-hidden className="bg-primary/50 h-px w-6" />
            Evaluation
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight">Assessments</h2>
          <p className="text-muted-foreground mt-1 max-w-md text-sm leading-6">
            Build quizzes and exams, attach questions, then publish to students.
          </p>
        </div>
        <AssessmentFormDialog offeringId={courseId} />
      </header>

      {!isLoading && !isError && items.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums">
            <FileQuestion className="text-primary h-3.5 w-3.5" aria-hidden />
            {items.length} {items.length === 1 ? "assessment" : "assessments"}
          </span>
          <span className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums">
            <Send className="text-success h-3.5 w-3.5" aria-hidden />
            {publishedCount} published
          </span>
          <span className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums">
            <SquarePen className="text-warning h-3.5 w-3.5" aria-hidden />
            {draftCount} {draftCount === 1 ? "draft" : "drafts"}
          </span>
          {caCount > 0 && (
            <span className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tabular-nums">
              <ClipboardCheck className="text-info h-3.5 w-3.5" aria-hidden />
              {caCount} CA {caCount === 1 ? "exam" : "exams"}
            </span>
          )}
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load assessments"
          description={
            (error as Error)?.message ??
            "The server rejected the request. Check the backend log and try again."
          }
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={FileQuestion}
          title="No assessments yet"
          description="Create your first quiz or exam — students will be notified as soon as you publish it."
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="space-y-3">
          {items.map((a) => (
            <Link key={a.id} href={`${basePath}/${a.id}`} className="block">
              <GlassCard className="cv-auto group p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{a.assessmentType}</Badge>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-wide uppercase ring-1",
                          STATUS_TONE[a.status ?? "DRAFT"] ?? STATUS_TONE.DRAFT
                        )}
                      >
                        {a.status ?? "DRAFT"}
                      </span>
                      <Badge>{a.totalPoints} pts</Badge>
                      {a.timeLimitMinutes ? (
                        <Badge variant="outline">
                          <Timer className="mr-1 h-3 w-3" aria-hidden />
                          {a.timeLimitMinutes} min
                        </Badge>
                      ) : null}
                      {a.isCodeGated && (
                        <Badge variant="info">CA · Code required</Badge>
                      )}
                    </div>
                    <h3 className="mt-2 font-semibold break-words">{a.title}</h3>
                    {a.availableFrom && (
                      <p className="text-muted-foreground mt-1 text-xs">
                        Opens {formatDateTime(a.availableFrom)}
                        {a.availableUntil &&
                          ` · Closes ${formatDateTime(a.availableUntil)}`}
                      </p>
                    )}
                    {a.status === "DRAFT" && (
                      <p className="text-warning mt-2 text-xs">
                        Draft — add questions, then publish to students
                      </p>
                    )}
                  </div>
                  <ChevronRight className="text-muted-foreground mt-1 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
