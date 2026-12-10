"use client";
import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  FileQuestion,
  Layers,
  Search,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { AuthGate } from "@/components/layout/auth-gate";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourseOfferings } from "@/features/courses/hooks/useOfferings";
import { cn } from "@/lib/utils/cn";
import { useDebounce } from "@/hooks/useDebounce";

export default function AdminCourseAssessmentsIndexPage() {
  return (
    <AuthGate requiredPermission="assessments.view">
      <OfferingsContent />
    </AuthGate>
  );
}

function OfferingsContent() {
  const { data, isLoading, isError, error, refetch } = useCourseOfferings({
    page: 1,
    pageSize: 100,
  });
  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("");
  const [status, setStatus] = useState("");
  const [programme, setProgramme] = useState("");
  const debouncedSearch = useDebounce(search, 250);

  const all = useMemo(() => data?.data ?? [], [data]);

  const semesters = useMemo(
    () =>
      Array.from(new Set(all.map((o) => o.semester.name))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [all]
  );
  const programmes = useMemo(
    () =>
      Array.from(new Set(all.map((o) => o.programme.name))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [all]
  );
  const statuses = useMemo(
    () => Array.from(new Set(all.map((o) => o.status))).sort(),
    [all]
  );

  const offerings = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return all
      .filter((o) => {
        if (semester && o.semester.name !== semester) return false;
        if (status && o.status !== status) return false;
        if (programme && o.programme.name !== programme) return false;
        if (!term) return true;
        return [o.course.code, o.course.title, o.programme.name, o.semester.name]
          .join(" ")
          .toLowerCase()
          .includes(term);
      })
      .sort((a, b) => a.course.code.localeCompare(b.course.code));
  }, [all, debouncedSearch, semester, status, programme]);

  const hasFilters = Boolean(search || semester || status || programme);
  const reset = () => {
    setSearch("");
    setSemester("");
    setStatus("");
    setProgramme("");
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
            <span aria-hidden className="bg-primary/50 h-px w-6" />
            Assessment management
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Course Assessments
          </h1>
          <p className="text-muted-foreground mt-1 max-w-xl text-sm leading-6">
            Pick a course offering to create, import and publish its quizzes and
            CA exams.
          </p>
        </div>
        {!isLoading && !isError && (
          <div className="text-muted-foreground flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              {offerings.length} of {all.length} offerings
            </span>
          </div>
        )}
      </header>

      {/* ─── Filters ─────────────────────────────────────────────── */}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <div className="relative sm:col-span-2 xl:col-span-2">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2" />
          <Input
            placeholder="Search course code, title, programme…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9 text-sm"
          />
        </div>
        <Select
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className="h-10 text-sm"
          options={[
            { value: "", label: "All semesters" },
            ...semesters.map((s) => ({ value: s, label: s })),
          ]}
          aria-label="Filter by semester"
        />
        <Select
          value={programme}
          onChange={(e) => setProgramme(e.target.value)}
          className="h-10 text-sm"
          options={[
            { value: "", label: "All programmes" },
            ...programmes.map((p) => ({ value: p, label: p })),
          ]}
          aria-label="Filter by programme"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 text-sm"
          options={[
            { value: "", label: "All statuses" },
            ...statuses.map((s) => ({ value: s, label: s })),
          ]}
          aria-label="Filter by status"
        />
      </div>
      {hasFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={reset}
            className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      {isLoading && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          title="Could not load course offerings"
          description={(error as Error)?.message}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && offerings.length === 0 && (
        <EmptyState
          icon={hasFilters ? Search : BookOpen}
          title={hasFilters ? "No offerings match your filters" : "No course offerings"}
          description={
            hasFilters
              ? "Try clearing the filters or searching a different term."
              : "Create course offerings before managing assessments."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={reset}
                className="text-primary text-sm font-medium hover:underline"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      )}

      {!isLoading && !isError && offerings.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {offerings.map((o) => (
            <Link
              key={o.id}
              href={`/admin/courses/${o.id}/assessments`}
              className="group block"
            >
              <div
                className={cn(
                  "border-border/60 hover:border-primary/40 relative h-full overflow-hidden rounded-2xl border bg-white/85 p-4 shadow-[0_16px_36px_-24px_hsl(222_47%_22%/0.4)] backdrop-blur transition-all duration-200",
                  "hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-24px_hsl(222_47%_22%/0.5)] dark:bg-slate-800/75"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="bg-primary/10 text-primary rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold">
                        {o.course.code}
                      </span>
                      <Badge
                        variant={o.status === "ACTIVE" ? "success" : "default"}
                        className="text-[10px]"
                      >
                        {o.status}
                      </Badge>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm leading-snug font-semibold">
                      {o.course.title}
                    </h3>
                    <p className="text-muted-foreground mt-1 truncate text-xs">
                      {o.programme.name}
                    </p>
                  </div>
                  <ChevronRight className="text-muted-foreground group-hover:text-primary mt-1 h-4 w-4 shrink-0 transition-colors" />
                </div>

                <div className="border-border/50 mt-3 flex items-center gap-3 border-t pt-3 text-[11px]">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    {o.semester.name}
                  </span>
                  <span className="bg-border/70 h-3 w-px" />
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Sec {o.section}
                  </span>
                  <span className="bg-border/70 ml-auto h-3 w-px" />
                  <span className="text-primary flex items-center gap-1 font-medium opacity-0 transition-opacity group-hover:opacity-100">
                    <FileQuestion className="h-3 w-3" />
                    Manage
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
