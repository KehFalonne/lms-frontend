"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  GraduationCap,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { AuthGate } from "@/components/layout/auth-gate";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourseOfferings } from "@/features/courses/hooks/useOfferings";
import {
  useDecidePendingEnrollment,
  useStaffPendingEnrollments,
} from "@/features/courses/hooks/useEnrollments";
import { get } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import type { ApiResponse } from "@/types/api.types";
import { useDebounce } from "@/hooks/useDebounce";

interface SemesterOption {
  id: string;
  name: string;
  isCurrent: boolean;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">Active</Badge>;
    case "DRAFT":
      return <Badge variant="outline">Draft</Badge>;
    case "COMPLETED":
      return <Badge variant="info">Completed</Badge>;
    case "ARCHIVED":
      return <Badge variant="warning">Archived</Badge>;
    case "CANCELLED":
      return <Badge variant="danger">Cancelled</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
}

export default function StaffEnrollmentsPage() {
  return (
    <AuthGate requireStaff>
      <EnrollmentsContent />
    </AuthGate>
  );
}

function EnrollmentsContent() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [semesterFilter, setSemesterFilter] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useCourseOfferings({
    page,
    pageSize: 50,
    search: debouncedSearch || undefined,
    status: statusFilter === "ALL" ? undefined : statusFilter,
    semester: semesterFilter || undefined,
  });

  const { data: semestersData } = useQuery({
    queryKey: ["staff-semesters-options"],
    queryFn: () => get<ApiResponse<SemesterOption[]>>("/semesters/"),
  });

  const semesters = semestersData?.data ?? [];
  const rawOfferings = data?.data ?? [];
  const meta = data?.meta ?? {
    page: 1,
    pageSize: 50,
    total: 0,
    totalPages: 1,
  };

  const offerings = rawOfferings;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Staff Workspace"
        title="Enrollment Processing"
        description="Find a course offering, review its roster, and enroll or withdraw students."
      />

      {/* ── Pending Requests Inbox ────────────────────────────────── */}
      <PendingRequestsInbox />

      {/* ── Filter Bar ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
          <Input
            placeholder="Search code, title, section..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={semesterFilter}
            onChange={(e) => {
              setSemesterFilter(e.target.value);
              setPage(1);
            }}
            className="w-48 text-xs"
            options={[
              { value: "", label: "All Semesters" },
              ...semesters.map((s) => ({
                value: s.id,
                label: s.isCurrent ? `${s.name} (Current)` : s.name,
              })),
            ]}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-36 text-xs"
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "DRAFT", label: "Draft" },
              { value: "ACTIVE", label: "Active" },
              { value: "COMPLETED", label: "Completed" },
              { value: "ARCHIVED", label: "Archived" },
              { value: "CANCELLED", label: "Cancelled" },
            ]}
          />
        </div>
      </div>

      {/* ── Offerings Content ───────────────────────────────────────── */}
      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load course offerings"
          description="Failed to fetch course offerings from server."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && offerings.length === 0 && (
        <EmptyState
          icon={UserPlus}
          title="No course offerings found"
          description="Adjust your filters, or wait for the academic office to schedule offerings this semester."
        />
      )}

      {!isLoading && !isError && offerings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offerings.map((o) => {
            const enrolledPct =
              o.capacity > 0
                ? Math.min(100, Math.round((o.enrolledCount / o.capacity) * 100))
                : 0;
            const remainingSlots = Math.max(0, o.capacity - o.enrolledCount);

            return (
              <div
                key={o.id}
                className="ring-primary/10 flex flex-col justify-between rounded-2xl border border-white/60 bg-white/85 p-5 shadow-[0_24px_48px_-28px_hsl(222_47%_22%/0.5)] ring-1 backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_34px_64px_-28px_hsl(222_47%_22%/0.6)] dark:border-white/10 dark:bg-slate-800/75"
              >
                <div className="space-y-3.5">
                  {/* Top line */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="course-code bg-primary/10 text-primary ring-primary/20 rounded-lg px-2 py-0.5 text-xs font-bold tracking-wide ring-1">
                          {o.course.code}
                        </span>
                        <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                          Sec {o.section}
                        </span>
                      </div>
                      <h3 className="text-foreground mt-1 line-clamp-1 text-sm font-semibold sm:text-base">
                        {o.course.title}
                      </h3>
                    </div>
                    {getStatusBadge(o.status)}
                  </div>

                  {/* Metadata */}
                  <div className="text-muted-foreground border-border/40 space-y-1.5 border-t pt-2.5 text-xs">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="text-primary h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-1">{o.semester.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="text-info h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-1">{o.programme.name}</span>
                    </div>
                  </div>

                  {/* Enrollment Progress */}
                  <div className="bg-muted/40 border-border/40 space-y-1.5 rounded-xl border p-2.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Users className="text-primary h-3 w-3" />
                        Enrollment
                      </span>
                      <span className="text-foreground font-semibold">
                        {o.enrolledCount} / {o.capacity} ({enrolledPct}%)
                      </span>
                    </div>
                    <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          enrolledPct >= 100
                            ? "bg-danger"
                            : enrolledPct >= 80
                              ? "bg-warning"
                              : "bg-primary"
                        )}
                        style={{ width: `${enrolledPct}%` }}
                      />
                    </div>
                    <p className="text-muted-foreground text-[11px]">
                      {remainingSlots} slot{remainingSlots === 1 ? "" : "s"} remaining
                    </p>
                  </div>
                </div>

                {/* Bottom action */}
                <div className="border-border/40 mt-4 border-t pt-3">
                  <Link href={`/staff/enrollments/${o.id}`} className="block w-full">
                    <Button
                      size="sm"
                      className="hover:border-primary/50 h-8 w-full justify-between px-2.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Users className="text-primary h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Process Enrollments</span>
                      </span>
                      <ArrowUpRight className="text-primary h-3.5 w-3.5 shrink-0" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && !isError && offerings.length > 0 && (
        <Pagination meta={meta} onPageChange={setPage} />
      )}
    </div>
  );
}

function PendingRequestsInbox() {
  const { data, isLoading, isError } = useStaffPendingEnrollments();
  const decide = useDecidePendingEnrollment();

  const pending = data?.data ?? [];

  if (isLoading) {
    return (
      <div className="bg-muted/30 text-muted-foreground flex items-center gap-2 rounded-xl border p-3 text-xs">
        <Clock className="h-3.5 w-3.5 animate-pulse" />
        Checking pending enrollment requests…
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-muted-foreground text-xs">
        Could not load pending enrollment requests. Refresh to try again.
      </p>
    );
  }

  if (pending.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Clock className="text-warning h-4 w-4" aria-hidden />
        <h2 className="text-sm font-semibold">Pending Enrollment Requests</h2>
        <Badge variant="warning">{pending.length}</Badge>
      </div>

      <div className="bg-card divide-border/60 overflow-hidden rounded-xl border divide-y">
        {pending.map((row) => {
          const student = row.student;
          const o = row.courseOffering;
          const name =
            student.fullName ||
            `${student.firstName} ${student.lastName}`.trim() ||
            "Unnamed Student";

          return (
            <div
              key={row.id}
              className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar
                  src={student.avatar ?? undefined}
                  fallback={name.slice(0, 2).toUpperCase()}
                  className="h-8 w-8 text-xs"
                />
                <div className="min-w-0">
                  <p className="text-foreground truncate text-xs font-semibold">
                    {name}
                  </p>
                  <p className="text-muted-foreground truncate text-[11px]">
                    {student.universityId || student.email} · requested{" "}
                    {formatDate(row.enrolledAt)}
                  </p>
                </div>
              </div>

              <Link
                href={`/staff/enrollments/${o.id}`}
                className="hover:border-primary/40 group flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition-colors"
              >
                <span className="course-code bg-primary/10 text-primary ring-primary/20 shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide ring-1">
                  {o.course.code}
                </span>
                <span className="text-foreground group-hover:text-primary min-w-0 truncate text-xs font-medium">
                  {o.course.title}
                </span>
                <span className="text-muted-foreground shrink-0 text-[11px]">
                  Sec {o.section} · {o.semester.name}
                </span>
              </Link>

              <div className="flex shrink-0 items-center gap-1.5 lg:justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-success hover:bg-success/10 h-7 gap-1 px-2 text-xs"
                  onClick={() =>
                    decide.mutate({
                      offeringId: o.id,
                      studentId: student.id,
                      status: "ACTIVE",
                    })
                  }
                  loading={decide.isPending}
                >
                  <Check className="h-3 w-3" aria-hidden />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger hover:bg-danger/10 h-7 gap-1 px-2 text-xs"
                  onClick={() =>
                    decide.mutate({
                      offeringId: o.id,
                      studentId: student.id,
                      status: "WITHDRAWN",
                    })
                  }
                  loading={decide.isPending}
                >
                  <X className="h-3 w-3" aria-hidden />
                  Reject
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
