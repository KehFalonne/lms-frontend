"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ClipboardCheck,
  FileQuestion,
  KeyRound,
  ListChecks,
  Plus,
  Send,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { GlassCard, PanelHeader } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AssessmentQuestionsList } from "@/features/assessments/components/assessment-questions-list";
import { QuestionEditorDialog } from "@/features/assessments/components/question-editor-dialog";
import { QuestionPickerDialog } from "@/features/assessments/components/question-picker-dialog";
import {
  useAssessment,
  useAssessmentQuestions,
  usePublishAssessment,
  useQuestionBanks,
  useCreateQuestionBank,
  useGenerateCode,
  useUpdateAssessment,
} from "@/features/assessments/hooks/useAssessments";
import { isCaConfiguredAssessment } from "@/features/assessments/types/assessment.types";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useFeatureFlag } from "@/features/settings/hooks/useFeatureFlag";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const STATUS_CHIP: Record<string, string> = {
  PUBLISHED: "bg-success/10 text-success ring-success/20",
  DRAFT: "bg-warning/10 text-warning ring-warning/25",
  CLOSED: "bg-muted text-muted-foreground",
  ARCHIVED: "bg-muted text-muted-foreground",
};

export function AssessmentBuilder({
  courseId,
  assessmentId,
  basePath,
  canPublish = true,
  publishScope = "any",
  showCaPanels = true,
}: {
  courseId: string;
  assessmentId: string;
  basePath: string;
  /** Publish is admin/staff only, or creator-scoped for lecturers (enforced server-side too). */
  canPublish?: boolean;
  /** "own" limits publishing to assessments created by the current user. */
  publishScope?: "any" | "own";
  /** CA exam setup, access code, and proctoring panels — admin/staff only. */
  showCaPanels?: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const assessmentQ = useAssessment(assessmentId);
  const questionsQ = useAssessmentQuestions(assessmentId);
  const banksQ = useQuestionBanks(courseId);
  const createBank = useCreateQuestionBank(courseId);
  const publish = usePublishAssessment(courseId);
  const generateCode = useGenerateCode(assessmentId);
  const update = useUpdateAssessment(assessmentId);
  const proctoringOn = useFeatureFlag("feature.proctoring");

  const [pickerOpen, setPickerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);

  const a = assessmentQ.data?.data;
  const questions = questionsQ.data?.data ?? [];
  const banks = banksQ.data?.data ?? [];
  const firstBankId = banks[0]?.id ?? "";

  const totalPoints = questions.reduce((sum, q) => sum + Number(q.points), 0);

  if (assessmentQ.isLoading) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (assessmentQ.isError) {
    return <ErrorState onRetry={() => assessmentQ.refetch()} />;
  }

  if (!a) {
    return <div className="text-muted-foreground text-sm">Assessment not found.</div>;
  }

  const isCaAssessment = a ? isCaConfiguredAssessment(a) : false;

  // Creator-scoped publishing (lecturers) excludes CA assessments —
  // those always require admin/staff, enforced server-side too.
  const canPublishThis =
    canPublish &&
    (publishScope === "any" ||
      (a.createdBy?.id === user?.id && !isCaAssessment));

  const onPublish = () => {
    publish.mutate(assessmentId, {
      onSuccess: () => {
        setConfirmPublish(false);
        router.push(basePath);
      },
    });
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={basePath}
          className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to assessments
        </Link>

        <Link href={`${basePath}/${assessmentId}/attempts`} className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            <ClipboardCheck className="mr-1.5 h-4 w-4" />
            View attempts
          </Button>
        </Link>
      </div>

      {/* ── Assessment summary ─────────────────────────────────── */}
      <GlassCard className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">{a.assessmentType}</Badge>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-wide uppercase ring-1",
              STATUS_CHIP[a.status ?? "DRAFT"] ?? STATUS_CHIP.DRAFT
            )}
          >
            {a.status ?? "DRAFT"}
          </span>
          <Badge>
            <ListChecks className="mr-1 h-3 w-3" aria-hidden />
            {totalPoints} pts
          </Badge>
          {a.timeLimitMinutes ? (
            <Badge variant="outline">{a.timeLimitMinutes} min</Badge>
          ) : null}
          {a.maxAttempts > 1 && <Badge variant="outline">{a.maxAttempts} attempts</Badge>}
          {a.isCodeGated && <Badge variant="info">CA · Code required</Badge>}
        </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight break-words sm:text-2xl">
          {a.title}
        </h1>
        {a.description && (
          <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm leading-6">
            {a.description}
          </p>
        )}
        {(a.availableFrom || a.availableUntil) && (
          <p className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {a.availableFrom && <span>Opens {formatDateTime(a.availableFrom)}</span>}
            {a.availableUntil && <span>Closes {formatDateTime(a.availableUntil)}</span>}
          </p>
        )}

        <div className="mt-5 flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {canPublishThis && a.status === "DRAFT" && (
            <Button
              onClick={() => setConfirmPublish(true)}
              disabled={questions.length === 0}
              className="w-full sm:w-auto"
            >
              <Send className="mr-1.5 h-4 w-4" />
              Publish assessment
            </Button>
          )}
          {canPublishThis && a.status === "DRAFT" && questions.length === 0 && (
            <p className="text-muted-foreground text-xs sm:self-center">
              Add at least one question to publish.
            </p>
          )}
          {!canPublishThis && a.status === "DRAFT" && publishScope === "own" && (
            <p className="text-muted-foreground text-xs sm:self-center">
              {isCaAssessment
                ? "CA assessments are published by an administrator."
                : "Only the creator or an administrator can publish this assessment."}
            </p>
          )}
        </div>
      </GlassCard>

      {/* ── CA workflow panel — admin/staff only ──────────────── */}
      {showCaPanels && (
        <GlassCard>
          <PanelHeader
            icon={ShieldCheck}
            tone="warning"
            title="CA Exam Setup"
            right={
              <Badge variant={a.isCodeGated ? "success" : "default"}>
                {a.isCodeGated ? "Code-gated" : "Open"}
              </Badge>
            }
          />
          <div className="space-y-4 p-4 pt-1 sm:px-5 sm:pb-5">
            <p className="text-muted-foreground -mt-2 text-xs sm:-mt-3">
              Code-gated exam flow with late-entry cutoff and server-enforced timing.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Opens at (earliest entry)
                </label>
                <Input
                  type="datetime-local"
                  value={toLocalInput(a.caOpensAt)}
                  onChange={(e) =>
                    update.mutate({
                      caOpensAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Last entry at (late cutoff)
                </label>
                <Input
                  type="datetime-local"
                  value={toLocalInput(a.caLastEntryAt)}
                  onChange={(e) =>
                    update.mutate({
                      caLastEntryAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Questions to serve per student (optional)
                </label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Leave blank to serve all questions"
                  value={a.serveQuestionCount ?? ""}
                  onChange={(e) =>
                    update.mutate({
                      serveQuestionCount: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </div>
              <div className="flex items-end">
                <label className="flex min-h-10 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={a.randomizeQuestionOrder ?? false}
                    onChange={(e) =>
                      update.mutate({
                        randomizeQuestionOrder: e.target.checked,
                      })
                    }
                    className="h-4 w-4"
                  />
                  Randomize question order
                </label>
              </div>
            </div>

            <div className="border-border bg-surface/50 rounded-xl border p-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <KeyRound className="h-3.5 w-3.5" />
                    Access code
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {a.hasAccessCode
                      ? "A code is set. Share it with students at the start of the window."
                      : "No code set yet."}
                  </p>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateCode.mutate()}
                    loading={generateCode.isPending}
                    className="w-full sm:w-auto"
                  >
                    {a.hasAccessCode ? "Regenerate" : "Generate code"}
                  </Button>
                </div>
              </div>
              {generateCode.data?.data?.code && (
                <div className="border-success/30 bg-success/10 mt-3 rounded-lg border p-3">
                  <p className="text-success text-xs font-semibold uppercase">
                    New code — copy it now, it won&apos;t be shown again
                  </p>
                  <p className="mt-1 font-mono text-xl tracking-widest">
                    {generateCode.data.data.code}
                  </p>
                </div>
              )}
            </div>

            {proctoringOn && (
            <div className="border-border bg-surface/50 rounded-xl border p-3.5">
              <div className="mb-3">
                <h4 className="text-sm font-semibold">Proctoring</h4>
                <p className="text-muted-foreground mt-1 text-xs">
                  Records browser integrity events. Auto-submit is enforced by the server
                  when the configured threshold is reached.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={a.proctoringEnabled ?? false}
                    onChange={(e) => update.mutate({ proctoringEnabled: e.target.checked })}
                    className="h-4 w-4"
                  />
                  Enable proctoring
                </label>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Enforcement mode
                  </label>
                  <select
                    value={a.proctoringEnforcement ?? "REVIEW_ONLY"}
                    onChange={(e) =>
                      update.mutate({
                        proctoringEnforcement: e.target.value as
                          "REVIEW_ONLY" | "AUTO_SUBMIT",
                      })
                    }
                    className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                    disabled={!a.proctoringEnabled}
                  >
                    <option value="REVIEW_ONLY">Review only</option>
                    <option value="AUTO_SUBMIT">Automatically submit</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Maximum violations
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={a.proctoringMaxViolations ?? 0}
                    onChange={(e) =>
                      update.mutate({
                        proctoringMaxViolations: Math.max(0, Number(e.target.value)),
                      })
                    }
                    disabled={!a.proctoringEnabled}
                  />
                  <p className="text-muted-foreground mt-1 text-xs">
                    Use 0 to record events without automatic enforcement.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Browser mode</label>
                  <select
                    value={a.proctoringMode ?? "LOGGING"}
                    onChange={(e) =>
                      update.mutate({
                        proctoringMode: e.target.value as "LOGGING" | "LOCKDOWN",
                      })
                    }
                    className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                    disabled={!a.proctoringEnabled}
                  >
                    <option value="LOGGING">Logging only</option>
                    <option value="LOCKDOWN">Strict lockdown</option>
                  </select>
                </div>
              </div>
            </div>
            )}
          </div>
        </GlassCard>
      )}

      {/* ── Questions ──────────────────────────────────────────── */}
      <GlassCard>
        <PanelHeader
          icon={FileQuestion}
          tone="primary"
          title={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Questions
              <span className="text-muted-foreground text-[11px] font-medium">
                {questions.length} question{questions.length === 1 ? "" : "s"} ·{" "}
                {totalPoints} total points
              </span>
            </span>
          }
          right={
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPickerOpen(true)}
                className="w-full"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                From bank
              </Button>
              <Button
                size="sm"
                onClick={() => setEditorOpen(true)}
                disabled={banks.length === 0}
                className="w-full"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                New question
              </Button>
            </div>
          }
        />
        <div className="p-4 pt-1 sm:px-5 sm:pb-5">
          {banksQ.isError ? (
            <ErrorState onRetry={() => banksQ.refetch()} />
          ) : questionsQ.isError ? (
            <ErrorState onRetry={() => questionsQ.refetch()} />
          ) : banks.length === 0 ? (
            <EmptyState
              icon={FileQuestion}
              title="No question bank"
              description="Create a course question bank before importing or adding questions."
              action={
                <Button
                  onClick={() => createBank.mutate("Course Question Bank")}
                  loading={createBank.isPending}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Create question bank
                </Button>
              }
            />
          ) : (
            <AssessmentQuestionsList assessmentId={assessmentId} />
          )}
        </div>
      </GlassCard>

      <QuestionPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        assessmentId={assessmentId}
        courseOfferingId={courseId}
      />

      {firstBankId && (
        <QuestionEditorDialog
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          bankId={firstBankId}
        />
      )}

      <Dialog
        open={confirmPublish}
        onClose={() => !publish.isPending && setConfirmPublish(false)}
        title="Publish assessment?"
        description={`Students will be notified and can start taking "${a.title}" as soon as it becomes available.`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmPublish(false)}
              disabled={publish.isPending}
            >
              Cancel
            </Button>
            <Button onClick={onPublish} loading={publish.isPending}>
              Publish
            </Button>
          </>
        }
      >
        <p className="text-muted-foreground text-sm">
          {questions.length} question(s) · {totalPoints} total points.
        </p>
      </Dialog>
    </div>
  );
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
