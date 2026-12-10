"use client";
import { use, useMemo, useState } from "react";
import { Activity, CheckCircle2, CircleDashed, Clock, Download, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { GlassCard, PanelHeader } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import {
  getCourseProgressInsights,
  getLecturerContentProgress,
} from "@/features/content/api/content.api";

type ReportRow =
  Awaited<ReturnType<typeof getLecturerContentProgress>> extends {
    data: infer T;
  }
    ? T extends { rows: infer R }
      ? R extends (infer Row)[]
        ? Row
        : never
      : never
    : never;

const statusLabels = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
} as const;

export default function LecturerContentProgressPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const [moduleId, setModuleId] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [studentId, setStudentId] = useState("all");

  const query = useQuery({
    queryKey: ["lecturer-content-progress", courseId],
    queryFn: () => getLecturerContentProgress(courseId),
    staleTime: 30_000,
  });
  const insightsQuery = useQuery({
    queryKey: ["course-progress-insights", courseId],
    queryFn: () => getCourseProgressInsights(courseId),
    staleTime: 60_000,
  });
  const insights = insightsQuery.data?.data;
  const report = query.data?.data;
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (report?.rows ?? []).filter((row: ReportRow) => {
      const matchesModule = moduleId === "all" || row.moduleId === moduleId;
      const matchesStatus = status === "all" || row.status === status;
      const matchesStudent = studentId === "all" || row.studentId === studentId;
      const matchesSearch =
        !term ||
        row.studentName.toLowerCase().includes(term) ||
        row.studentNumber.toLowerCase().includes(term) ||
        row.contentTitle.toLowerCase().includes(term);
      return matchesModule && matchesStatus && matchesStudent && matchesSearch;
    });
  }, [moduleId, report?.rows, search, status, studentId]);

  const students = useMemo(
    () =>
      Array.from(
        new Map(
          (report?.rows ?? []).map((row) => [
            row.studentId,
            { id: row.studentId, name: row.studentName, number: row.studentNumber },
          ])
        ).values()
      ).sort((a, b) => a.name.localeCompare(b.name)),
    [report?.rows]
  );
  const summary = useMemo(() => {
    const total = rows.length;
    const completed = rows.filter((row) => row.status === "COMPLETED").length;
    const inProgress = rows.filter((row) => row.status === "IN_PROGRESS").length;
    const notStarted = rows.filter((row) => row.status === "NOT_STARTED").length;
    const average =
      total === 0
        ? 0
        : Math.round(rows.reduce((sum, row) => sum + row.progressPercent, 0) / total);
    return { total, completed, inProgress, notStarted, average };
  }, [rows]);
  const selectedStudent = students.find((student) => student.id === studentId);
  const selectedStudentRows = studentId === "all" ? [] : rows;
  const selectedCompleted = selectedStudentRows.filter(
    (row) => row.status === "COMPLETED"
  ).length;

  function exportCsv() {
    const header = [
      "Student",
      "Student number",
      "Module",
      "Content",
      "Type",
      "Required",
      "Progress %",
      "Status",
      "Started at",
      "Completed at",
      "Last accessed at",
      "Viewed",
      "Downloaded",
    ];
    const escape = (value: string | number | boolean | null) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [
      header,
      ...rows.map((row) => [
        row.studentName,
        row.studentNumber,
        row.moduleTitle,
        row.contentTitle,
        row.contentType,
        row.isRequired ? "Yes" : "No",
        row.progressPercent,
        statusLabels[row.status],
        row.startedAt,
        row.completedAt,
        row.lastAccessedAt,
        row.viewed ? "Yes" : "No",
        row.downloaded ? "Yes" : "No",
      ]),
    ]
      .map((line) => line.map(escape).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "content-progress-report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (query.isLoading) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (query.isError) {
    return (
      <ErrorState
        title="Could not load content progress"
        description={(query.error as Error)?.message ?? "Please try again."}
        onRetry={() => query.refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
          <span aria-hidden className="bg-primary/50 h-px w-6" />
          Learning evidence
        </p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">Content progress</h2>
        <p className="text-muted-foreground mt-1 max-w-md text-sm leading-6">
          Review student engagement and completion evidence. This does not create academic
          marks.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          icon={Activity}
          tone="info"
          label="Records"
          value={summary.total}
          caption="filtered progress rows"
        />
        <StatCard
          icon={CheckCircle2}
          tone="success"
          label="Completed"
          value={summary.completed}
          caption="items fully completed"
        />
        <StatCard
          icon={Clock}
          tone="primary"
          label="In progress"
          value={summary.inProgress}
          caption="started, not finished"
        />
        <StatCard
          icon={CircleDashed}
          tone="warning"
          label="Not started"
          value={summary.notStarted}
          caption="not yet opened"
        />
        <StatCard
          icon={Activity}
          tone="success"
          label="Avg progress"
          value={`${summary.average}%`}
          caption="across filtered rows"
          progress={summary.average}
        />
      </div>

      {insights && (
        <div className="grid gap-4 lg:grid-cols-2">
          <GlassCard>
            <PanelHeader
              icon={Activity}
              tone="warning"
              title="At-risk students"
              right={
                insights.atRiskStudents.length > 0 ? (
                  <Badge variant="warning">{insights.atRiskStudents.length}</Badge>
                ) : undefined
              }
            />
            <div className="max-h-72 space-y-2 overflow-y-auto p-4">
              {insights.atRiskStudents.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No students flagged — everyone is on track.
                </p>
              ) : (
                insights.atRiskStudents.map((s) => (
                  <div
                    key={s.studentId}
                    className="border-border/60 flex items-center justify-between gap-3 rounded-xl border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {s.reasons
                          .map((r) =>
                            r === "LOW_COMPLETION"
                              ? "low completion"
                              : r === "BELOW_PASS_MARK"
                                ? "below pass mark"
                                : "no recent activity"
                          )
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-medium tabular-nums">
                        {s.completionPercent}% content
                      </p>
                      <p className="text-muted-foreground tabular-nums">
                        {s.assessmentAverage !== null
                          ? `${s.assessmentAverage}% assessments`
                          : "no graded work"}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>

          <GlassCard>
            <PanelHeader
              icon={CheckCircle2}
              tone="primary"
              title="Module breakdown"
              right={
                insights.weakestModule ? (
                  <span className="text-muted-foreground text-xs">
                    Weakest: {insights.weakestModule.title}
                  </span>
                ) : undefined
              }
            />
            <div className="max-h-72 space-y-3 overflow-y-auto p-4">
              {insights.moduleBreakdown.map((m) => (
                <div key={m.moduleId}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{m.title}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {m.completionPercent}% · {m.completedCount}/{m.itemCount} items
                    </span>
                  </div>
                  <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                    <div
                      className="bg-primary h-full rounded-full transition-[width]"
                      style={{ width: `${m.completionPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      <GlassCard>
        <PanelHeader icon={Search} tone="primary" title="Filter records" />
        <div className="flex flex-wrap items-center gap-3 px-5 pb-5">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student or content"
            className="min-w-56 max-w-xs"
            aria-label="Search student or content"
          />
          <Select
            value={moduleId}
            onChange={(event) => setModuleId(event.target.value)}
            className="w-44"
            options={[
              { value: "all", label: "All modules" },
              ...(report?.modules.map((module) => ({
                value: module.id,
                label: module.title,
              })) ?? []),
            ]}
            aria-label="Filter by module"
          />
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="w-40"
            options={[
              { value: "all", label: "All statuses" },
              ...Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
            ]}
            aria-label="Filter by status"
          />
          <Select
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            className="w-56"
            options={[
              { value: "all", label: "All students" },
              ...students.map((student) => ({
                value: student.id,
                label: `${student.name} (${student.number})`,
              })),
            ]}
            aria-label="Filter by student"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="ml-auto"
          >
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </GlassCard>

      {selectedStudent && (
        <div className="border-primary/20 bg-primary/5 rounded-2xl border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">{selectedStudent.name}</p>
              <p className="text-muted-foreground text-xs">{selectedStudent.number}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-medium">
                {selectedCompleted} of {selectedStudentRows.length} completed
              </p>
              <p className="text-muted-foreground text-xs">
                {selectedStudentRows.length
                  ? Math.round((selectedCompleted / selectedStudentRows.length) * 100)
                  : 0}
                % content completion
              </p>
            </div>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No progress records found"
          description="Published content and enrolled students will appear here."
        />
      ) : (
        <GlassCard className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="border-border/70 bg-surface/60 border-b">
              <tr>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Student
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Content
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Progress
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Status
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Completed
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Last accessed
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs uppercase">
                  Activity
                </th>
              </tr>
            </thead>
            <tbody className="divide-border/70 divide-y">
              {rows.map((row) => (
                <tr key={`${row.studentId}-${row.contentId}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{row.studentName}</p>
                    <p className="text-muted-foreground text-xs">{row.studentNumber}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{row.contentTitle}</p>
                    <p className="text-muted-foreground text-xs">{row.moduleTitle}</p>
                  </td>
                  <td className="px-4 py-3">{row.progressPercent}%</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        row.status === "COMPLETED"
                          ? "success"
                          : row.status === "IN_PROGRESS"
                            ? "info"
                            : "default"
                      }
                    >
                      {statusLabels[row.status]}
                    </Badge>
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {row.completedAt ? new Date(row.completedAt).toLocaleString() : "—"}
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {row.contentType === "PDF"
                      ? `${row.opened ? "Opened" : "Not opened"} · ${row.downloaded ? "Downloaded" : "Not downloaded"}`
                      : row.contentType === "AUDIO"
                        ? row.viewed
                          ? "Listened"
                          : "Not listened"
                        : row.contentType === "VIDEO"
                          ? row.viewed
                            ? "Watched"
                            : "Not watched"
                          : row.viewed
                            ? "Viewed"
                            : "Not viewed"}
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {row.lastAccessedAt
                      ? new Date(row.lastAccessedAt).toLocaleString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}
    </div>
  );
}
