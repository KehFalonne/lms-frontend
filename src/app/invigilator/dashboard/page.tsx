"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Flag,
  KeyRound,
  Radio,
  ShieldCheck,
} from "lucide-react";

import { AuthGate } from "@/components/layout/auth-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { GlassCard, PanelHeader } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { useCASessions } from "@/features/assessments/hooks/useCA";
import { formatDateTime } from "@/lib/utils/format";
import { normalizeError } from "@/lib/api/errors";
import type { CASession } from "@/features/assessments/types/assessment.types";

const monitorHref = (session: CASession) =>
  `/invigilator/sessions/${session.courseId}/${session.id}`;

export default function InvigilatorDashboardPage() {
  return (
    <AuthGate requireStaffProfile>
      <InvigilatorDashboard />
    </AuthGate>
  );
}

function InvigilatorDashboard() {
  const sessions = useCASessions();
  const rows = sessions.data?.data ?? [];

  const liveNow = rows.filter((s) => s.attemptStats.inProgressCount > 0);
  const flagged = rows.filter((s) => s.attemptStats.flagsCount > 0);
  const needsCode = rows.filter(
    (s) => !s.codeIssued && s.status === "PUBLISHED"
  );
  const liveStudents = rows.reduce((n, s) => n + s.attemptStats.inProgressCount, 0);
  const totalFlags = rows.reduce((n, s) => n + s.attemptStats.flagsCount, 0);

  const now = Date.now();
  const upcoming = rows
    .filter((s) => {
      const opens = s.caOpensAt
        ? new Date(s.caOpensAt).getTime()
        : s.availableFrom
          ? new Date(s.availableFrom).getTime()
          : null;
      return opens !== null && opens > now;
    })
    .sort((a, b) => {
      const ta = a.caOpensAt
        ? new Date(a.caOpensAt).getTime()
        : new Date(a.availableFrom ?? 0).getTime();
      const tb = b.caOpensAt
        ? new Date(b.caOpensAt).getTime()
        : new Date(b.availableFrom ?? 0).getTime();
      return ta - tb;
    })
    .slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Invigilator Dashboard"
        description="Issue CA entry codes, watch live progress, and act on integrity flags."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={ClipboardList}
          tone="primary"
          label="Assigned sessions"
          value={sessions.isLoading ? "—" : rows.length}
          caption="Proctored CAs assigned to you"
        />
        <StatCard
          icon={Radio}
          tone={sessions.isLoading || liveStudents === 0 ? "info" : "success"}
          label="Live now"
          value={sessions.isLoading ? "—" : liveStudents}
          caption="Students with active attempts"
          pulse={liveStudents > 0}
        />
        <StatCard
          icon={Flag}
          tone={totalFlags > 0 ? "warning" : "info"}
          label="Flags raised"
          value={sessions.isLoading ? "—" : totalFlags}
          caption="Integrity events across sessions"
          urgent={totalFlags > 0}
        />
      </div>

      {sessions.isLoading && <Skeleton className="h-32 w-full" />}
      {sessions.isError && (
        <ErrorState
          title="Could not load assigned sessions"
          description={normalizeError(sessions.error).message}
          onRetry={() => sessions.refetch()}
        />
      )}

      {!sessions.isLoading && !sessions.isError && (
        <>
          {rows.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No assigned CA sessions"
              description="When an administrator assigns you to a proctored assessment, it will appear here."
              action={
                <Link
                  href="/invigilator/sessions"
                  className="text-primary text-sm font-medium hover:underline"
                >
                  Open CA sessions
                </Link>
              }
            />
          ) : (
            <>
              <GlassCard>
                <PanelHeader
                  icon={AlertTriangle}
                  tone={flagged.length > 0 || needsCode.length > 0 ? "warning" : "success"}
                  title="Needs attention"
                />
                <div className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
                  {flagged.length === 0 && needsCode.length === 0 && (
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                      <CheckCircle2 className="text-success h-4 w-4" />
                      All clear — no integrity flags and every published session has an
                      entry code.
                    </div>
                  )}
                  {flagged.map((session) => (
                    <Link
                      key={session.id}
                      href={monitorHref(session)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2 text-sm transition-colors hover:bg-warning/10"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Flag className="text-warning h-4 w-4 shrink-0" />
                        <span className="truncate">
                          <span className="course-code mr-1.5">{session.courseCode}</span>
                          {session.title}
                        </span>
                      </span>
                      <Badge variant="warning">
                        {session.attemptStats.flagsCount}{" "}
                        {session.attemptStats.flagsCount === 1 ? "flag" : "flags"}
                      </Badge>
                    </Link>
                  ))}
                  {needsCode.map((session) => (
                    <Link
                      key={session.id}
                      href={monitorHref(session)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2 text-sm transition-colors hover:bg-warning/10"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <KeyRound className="text-warning h-4 w-4 shrink-0" />
                        <span className="truncate">
                          <span className="course-code mr-1.5">{session.courseCode}</span>
                          {session.title}
                        </span>
                      </span>
                      <span className="text-warning shrink-0 text-xs font-medium">
                        No entry code yet
                      </span>
                    </Link>
                  ))}
                </div>
              </GlassCard>

              {(liveNow.length > 0 || upcoming.length > 0) && (
                <GlassCard>
                  <PanelHeader
                    icon={Clock}
                    tone="info"
                    title="Today's sessions"
                    right={
                      <Link
                        href="/invigilator/sessions"
                        className="text-primary text-xs font-medium hover:underline"
                      >
                        View all
                      </Link>
                    }
                  />
                  <div className="divide-border/60 divide-y">
                    {liveNow.map((session) => (
                      <SessionRow key={session.id} session={session} live />
                    ))}
                    {upcoming
                      .filter((s) => !liveNow.includes(s))
                      .map((session) => (
                        <SessionRow key={session.id} session={session} />
                      ))}
                  </div>
                </GlassCard>
              )}

              {liveNow.length === 0 && upcoming.length === 0 && (
                <GlassCard>
                  <PanelHeader icon={ShieldCheck} tone="info" title="No activity right now" />
                  <p className="text-muted-foreground px-4 pb-4 text-sm sm:px-5 sm:pb-5">
                    Nothing is live or scheduled today. Past sessions remain available on
                    the sessions page for review.
                  </p>
                </GlassCard>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function SessionRow({ session, live = false }: { session: CASession; live?: boolean }) {
  const opensAt = session.caOpensAt ?? session.availableFrom;
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <span className="course-code">{session.courseCode}</span>
          {session.title}
          {live && (
            <Badge variant="success">
              <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-current align-middle" />
              Live
            </Badge>
          )}
        </p>
        <p className="text-muted-foreground text-xs">
          {opensAt
            ? `${live ? "Started" : "Opens"} ${formatDateTime(opensAt)}`
            : "No entry window configured"}
          {session.timeLimitMinutes ? ` · ${session.timeLimitMinutes} min limit` : ""}
          {!session.codeIssued && (
            <>
              {" · "}
              <span className="text-warning font-medium">No entry code</span>
            </>
          )}
        </p>
      </div>
      <Link
        href={monitorHref(session)}
        className="bg-primary text-primary-foreground hover:bg-primary/90 w-fit rounded-md px-3 py-2 text-sm font-medium"
      >
        Open monitor
      </Link>
    </div>
  );
}
