"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ClipboardList,
  Copy,
  Flag,
  KeyRound,
  Radio,
  Send,
  Users,
} from "lucide-react";

import { AuthGate } from "@/components/layout/auth-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCASessions,
  useGenerateAccessCode,
} from "@/features/assessments/hooks/useCA";
import { formatDateTime } from "@/lib/utils/format";
import { normalizeError } from "@/lib/api/errors";
import type { CASession } from "@/features/assessments/types/assessment.types";

const monitorHref = (session: CASession) =>
  `/invigilator/sessions/${session.courseId}/${session.id}`;

function bucketOf(session: CASession, now: number): "live" | "upcoming" | "past" | "scheduled" {
  if (session.attemptStats.inProgressCount > 0) return "live";
  const opens = session.caOpensAt
    ? new Date(session.caOpensAt).getTime()
    : session.availableFrom
      ? new Date(session.availableFrom).getTime()
      : null;
  const closes = session.caLastEntryAt
    ? new Date(session.caLastEntryAt).getTime()
    : session.availableUntil
      ? new Date(session.availableUntil).getTime()
      : null;
  if (opens !== null && opens > now) return "upcoming";
  if (closes !== null && closes < now) return "past";
  return "scheduled";
}

const BUCKET_LABEL: Record<string, string> = {
  live: "Live now",
  upcoming: "Upcoming",
  past: "Past",
  scheduled: "Scheduled",
};

export default function InvigilatorSessionsPage() {
  return (
    <AuthGate requireStaffProfile>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader
          title="CA Sessions"
          description="Your assigned examinations — issue entry codes and open the live monitor."
        />
        <SessionsList />
      </div>
    </AuthGate>
  );
}

function SessionsList() {
  const sessions = useCASessions();
  const rows = sessions.data?.data ?? [];
  const [codes, setCodes] = useState<Record<string, string>>({});

  if (sessions.isLoading) return <Skeleton className="h-40 w-full" />;
  if (sessions.isError) {
    return (
      <ErrorState
        title="Could not load CA sessions"
        description={normalizeError(sessions.error).message}
        onRetry={() => sessions.refetch()}
      />
    );
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No assigned CA sessions"
        description="Ask an administrator or lecturer to assign you to a proctored assessment."
      />
    );
  }

  const now = Date.now();
  const buckets = new Map<string, CASession[]>();
  for (const session of rows) {
    const key = bucketOf(session, now);
    buckets.set(key, [...(buckets.get(key) ?? []), session]);
  }
  const order = ["live", "upcoming", "scheduled", "past"] as const;

  return (
    <div className="space-y-6">
      {order.map((key) => {
        const group = buckets.get(key) ?? [];
        if (group.length === 0) return null;
        return (
          <section key={key} className="space-y-3">
            <h2 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase">
              {key === "live" && <Radio className="text-danger h-3.5 w-3.5 animate-pulse" />}
              {BUCKET_LABEL[key]}
              <Badge variant="outline">{group.length}</Badge>
            </h2>
            <Card className="divide-border divide-y">
              {group.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  code={codes[session.id]}
                  onCode={(value) =>
                    setCodes((prev) => ({ ...prev, [session.id]: value }))
                  }
                />
              ))}
            </Card>
          </section>
        );
      })}
    </div>
  );
}

function SessionCard({
  session,
  code,
  onCode,
}: {
  session: CASession;
  code?: string;
  onCode: (value: string) => void;
}) {
  const generate = useGenerateAccessCode(session.id);
  const stats = session.attemptStats;
  const opensAt = session.caOpensAt ?? session.availableFrom;
  const lastEntryAt = session.caLastEntryAt ?? session.availableUntil;

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied to clipboard.");
    } catch {
      toast.error("Could not copy the code.");
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="course-code">{session.courseCode}</span>
          <p className="font-medium">{session.title}</p>
          <Badge variant="outline">{session.assessmentType.replace("_", " ")}</Badge>
          <Badge
            variant={session.codeIssued ? "success" : "warning"}
          >
            {session.codeIssued ? "Code issued" : "No entry code"}
          </Badge>
        </div>
        <p className="text-muted-foreground text-xs">
          {opensAt ? `Opens ${formatDateTime(opensAt)}` : "No entry window configured"}
          {lastEntryAt ? ` · Last entry ${formatDateTime(lastEntryAt)}` : ""}
          {session.timeLimitMinutes ? ` · ${session.timeLimitMinutes} min limit` : ""}
          {session.invigilator ? ` · Invigilator: ${session.invigilator.name}` : ""}
        </p>
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {stats.enteredCount} entered
          </span>
          {stats.inProgressCount > 0 && (
            <span className="text-success inline-flex items-center gap-1 font-medium">
              <Radio className="h-3.5 w-3.5 animate-pulse" /> {stats.inProgressCount} live
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Send className="h-3.5 w-3.5" /> {stats.submittedCount} submitted
          </span>
          {stats.flagsCount > 0 && (
            <span className="text-warning inline-flex items-center gap-1 font-medium">
              <Flag className="h-3.5 w-3.5" /> {stats.flagsCount} flags
            </span>
          )}
        </div>
        {code && (
          <div className="border-primary/20 bg-primary/5 flex w-fit items-center gap-2 rounded-lg border px-3 py-2">
            <span className="font-mono text-lg tracking-widest">{code}</span>
            <Button size="sm" variant="ghost" onClick={copyCode} aria-label="Copy code">
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          loading={generate.isPending}
          onClick={() =>
            generate.mutate(undefined, {
              onSuccess: (response) => onCode(response.data.code),
            })
          }
        >
          <KeyRound className="mr-1 h-3.5 w-3.5" />
          {session.codeIssued ? "New code" : "Generate code"}
        </Button>
        <Link
          href={monitorHref(session)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-8 items-center rounded-md px-3 text-xs font-medium"
        >
          Open monitor
        </Link>
      </div>
    </div>
  );
}
