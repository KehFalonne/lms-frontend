"use client";

import { use, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  KeyRound,
  MessageSquare,
  Pause,
  Play,
  Radio,
  Send,
  Users,
} from "lucide-react";

import { AuthGate } from "@/components/layout/auth-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCAInvigilatorAction,
  useCAMonitoring,
  useGenerateAccessCode,
} from "@/features/assessments/hooks/useCA";
import { isCaConfiguredAssessment } from "@/features/assessments/types/assessment.types";
import type { CAMonitoringStudent } from "@/features/assessments/types/assessment.types";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ADMIN_ROLES, LECTURER_ROLES } from "@/lib/constants/routes";
import { formatDateTime } from "@/lib/utils/format";
import { normalizeError } from "@/lib/api/errors";

export default function CAMonitorPage({
  params,
}: {
  params: Promise<{ courseId: string; assessmentId: string }>;
}) {
  return (
    <AuthGate>
      <MonitorContent params={params} />
    </AuthGate>
  );
}

function statusVariant(status: string) {
  if (status === "IN_PROGRESS") return "success";
  if (status === "PAUSED") return "warning";
  if (status === "INVALIDATED" || status === "EXPIRED") return "danger";
  return "default";
}

export function MonitorContent({
  params,
  backHref,
  backLabel,
}: {
  params: Promise<{ courseId: string; assessmentId: string }>;
  backHref?: string;
  backLabel?: string;
}) {
  const { courseId, assessmentId } = use(params);
  const [newCode, setNewCode] = useState<string | null>(null);
  const monitoring = useCAMonitoring(assessmentId);
  const action = useCAInvigilatorAction(assessmentId);
  const codeMutation = useGenerateAccessCode(assessmentId);

  const payload = monitoring.data?.data;
  const students = payload?.students ?? [];
  const assessment = payload?.assessment;

  const { user } = useAuth();
  // CA monitoring is restricted to admins and the assigned invigilator —
  // lecturers never get access (enforced server-side too).
  const isAdmin =
    Boolean(user?.isSuperuser) ||
    (user?.roles ?? []).some((r) =>
      (ADMIN_ROLES as readonly string[]).includes(r)
    );
  const isLecturerOnly =
    !isAdmin &&
    (user?.roles ?? []).some((r) =>
      (LECTURER_ROLES as readonly string[]).includes(r)
    );
  const isAssignedInvigilator =
    Boolean(user?.staffProfile) && payload?.invigilator?.id === user?.id;
  const accessDenied =
    Boolean(assessment && isCaConfiguredAssessment(assessment)) &&
    isLecturerOnly &&
    !isAssignedInvigilator;

  const copyCode = async () => {
    if (!newCode) return;
    try {
      await navigator.clipboard.writeText(newCode);
      toast.success("Code copied to clipboard.");
    } catch {
      toast.error("Could not copy the code.");
    }
  };

  const runAction = (
    student: CAMonitoringStudent,
    actionName:
      | "MESSAGE"
      | "PAUSE"
      | "RESUME"
      | "FORCE_SUBMIT"
      | "TERMINATE"
      | "RESET_LOCKDOWN"
  ) => {
    if (
      actionName === "FORCE_SUBMIT" &&
      !window.confirm(
        `Submit ${student.student.firstName} ${student.student.lastName}'s attempt now? This cannot be undone.`
      )
    ) {
      return;
    }
    if (
      actionName === "TERMINATE" &&
      !window.confirm(
        `Terminate ${student.student.firstName} ${student.student.lastName}'s attempt? The attempt will be invalidated.`
      )
    ) {
      return;
    }
    const message =
      actionName === "MESSAGE"
        ? (window.prompt("Message to student") ?? "")
        : undefined;
    if (actionName === "MESSAGE" && !message) return;
    action.mutate({ attemptId: student.id, action: actionName, message });
  };

  return (
    <div>
      <Link
        href={
          backHref ??
          `/lecturer/courses/${courseId}/assessments/${assessmentId}/attempts`
        }
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {backLabel ?? "Back to attempts"}
      </Link>
      <PageHeader
        title={`CA Monitor${assessment ? ` · ${assessment.title}` : ""}`}
        description="Live student status, integrity events, and invigilator controls."
      />

      {monitoring.isLoading && <Skeleton className="h-40 w-full" />}
      {monitoring.isError && (
        <ErrorState
          title="Could not load CA monitor"
          description={normalizeError(monitoring.error).message}
          onRetry={() => monitoring.refetch()}
        />
      )}

      {!monitoring.isLoading && !monitoring.isError && accessDenied && (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm font-medium">CA monitoring is restricted</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Only the assigned invigilator or an administrator can monitor this CA
            assessment.
          </p>
        </div>
      )}

      {!monitoring.isLoading && !monitoring.isError && payload && assessment && !accessDenied && (
        <>
          <Card className="mb-4 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="course-code">
                {payload.courseOffering.courseCode}
              </span>
              <span className="text-muted-foreground text-sm">
                {payload.courseOffering.courseTitle}
              </span>
              <Badge variant="outline">
                {assessment.assessmentType.replace("_", " ")}
              </Badge>
              <Badge>{assessment.status}</Badge>
              {assessment.proctoringMode && (
                <Badge variant="outline">
                  {assessment.proctoringMode === "LOCKDOWN" ? "Lockdown" : "Logging"}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-2 text-xs">
              {assessment.caOpensAt
                ? `Entry opens ${formatDateTime(assessment.caOpensAt)}`
                : "No entry window configured"}
              {assessment.caLastEntryAt
                ? ` · Last entry ${formatDateTime(assessment.caLastEntryAt)}`
                : ""}
              {assessment.timeLimitMinutes
                ? ` · ${assessment.timeLimitMinutes} min limit`
                : ""}
              {payload.invigilator
                ? ` · Invigilator: ${payload.invigilator.name}`
                : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline">
                <Users className="mr-1 h-3 w-3" />
                {payload.summary.enteredCount} entered
              </Badge>
              <Badge variant={payload.summary.inProgressCount > 0 ? "success" : "outline"}>
                <Radio className="mr-1 h-3 w-3" />
                {payload.summary.inProgressCount} live
              </Badge>
              <Badge variant="outline">
                <Send className="mr-1 h-3 w-3" />
                {payload.summary.submittedCount} submitted
              </Badge>
              <Badge variant={payload.summary.flaggedCount > 0 ? "danger" : "outline"}>
                <Flag className="mr-1 h-3 w-3" />
                {payload.summary.flaggedCount} flags
              </Badge>
            </div>
          </Card>

          <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 font-medium">
                <KeyRound className="h-4 w-4" /> CA access code
              </p>
              <p className="text-muted-foreground text-xs">
                Only the assigned invigilator or an administrator can generate a code.
                Share it with students at exam start.
              </p>
              {newCode && (
                <p className="text-primary mt-2 font-mono text-xl tracking-widest">
                  {newCode}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {newCode && (
                <Button variant="outline" onClick={copyCode}>
                  <Copy className="mr-1 h-3.5 w-3.5" /> Copy
                </Button>
              )}
              <Button
                onClick={() =>
                  codeMutation.mutate(undefined, {
                    onSuccess: (response) => setNewCode(response.data.code),
                  })
                }
                loading={codeMutation.isPending}
              >
                Generate CA code
              </Button>
            </div>
          </Card>

          <Card className="divide-border divide-y">
            {students.length === 0 && (
              <div className="text-muted-foreground p-8 text-center text-sm">
                No students have entered this CA yet.
              </div>
            )}
            {students.map((student) => (
              <div
                key={student.id}
                className="flex flex-col gap-4 p-4 xl:flex-row xl:items-center xl:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">
                      {student.student.firstName} {student.student.lastName}
                    </p>
                    <Badge variant={statusVariant(student.status)}>
                      {student.status.replace("_", " ")}
                    </Badge>
                    {student.violationCount > 0 && (
                      <Badge variant="danger">
                        <Flag className="mr-1 h-3 w-3" />
                        {student.violationCount} flags
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {student.student.universityId} · Started{" "}
                    {formatDateTime(student.startedAt)}
                  </p>
                  <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                    <Clock className="h-3 w-3" />
                    {student.lastHeartbeatAt
                      ? `Last heartbeat ${formatDateTime(student.lastHeartbeatAt)}`
                      : "No heartbeat received"}
                    {student.latestEvent ? ` · ${student.latestEvent.type}` : ""}
                  </p>
                  {student.totalQuestions > 0 && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <span className="bg-muted h-1.5 w-28 overflow-hidden rounded-full">
                        <span
                          className="bg-primary block h-full rounded-full"
                          style={{
                            width: `${Math.min(
                              100,
                              (student.answeredCount / student.totalQuestions) * 100
                            )}%`,
                          }}
                        />
                      </span>
                      <span className="text-muted-foreground">
                        {student.answeredCount}/{student.totalQuestions} answered
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() => runAction(student, "MESSAGE")}
                  >
                    <MessageSquare className="mr-1 h-3.5 w-3.5" /> Message
                  </Button>
                  {student.status === "PAUSED" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => runAction(student, "RESUME")}
                    >
                      <Play className="mr-1 h-3.5 w-3.5" /> Resume
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => runAction(student, "PAUSE")}
                    >
                      <Pause className="mr-1 h-3.5 w-3.5" /> Pause
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() => runAction(student, "RESET_LOCKDOWN")}
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Reset lockdown
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() => runAction(student, "FORCE_SUBMIT")}
                  >
                    <Send className="mr-1 h-3.5 w-3.5" /> Submit
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={action.isPending}
                    onClick={() => runAction(student, "TERMINATE")}
                  >
                    <Ban className="mr-1 h-3.5 w-3.5" /> Terminate
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </>
      )}
      {action.isError && (
        <p className="text-danger mt-3 text-sm" role="alert">
          {normalizeError(action.error).message}
        </p>
      )}
    </div>
  );
}
