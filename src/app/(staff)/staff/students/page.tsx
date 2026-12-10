"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, GraduationCap, Search } from "lucide-react";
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
import { listUsers } from "@/features/admin/api/admin.api";
import { UserFormDialog } from "@/features/admin/components/user-form-dialog";
import type { AdminUser } from "@/features/admin/types/admin.types";
import { useDebounce } from "@/hooks/useDebounce";
import { relativeTime } from "@/lib/utils/format";

function getStatusBadge(status: AdminUser["status"]) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">Active</Badge>;
    case "PENDING":
      return <Badge variant="warning">Pending</Badge>;
    case "SUSPENDED":
      return <Badge variant="danger">Suspended</Badge>;
    case "LOCKED":
      return <Badge variant="danger">Locked</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default function StaffStudentsPage() {
  return (
    <AuthGate requireStaff>
      <StudentsContent />
    </AuthGate>
  );
}

function StudentsContent() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const debounced = useDebounce(search, 300);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["staff-students", { page, search: debounced, status }],
    queryFn: () =>
      listUsers({
        page,
        search: debounced || undefined,
        status: status || undefined,
        profile_type: "student",
      }),
    staleTime: 30_000,
  });

  const students = data?.data ?? [];
  const meta = data?.meta ?? {
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Staff Workspace"
        title="Student Records"
        description="Browse the student register, create and edit academic profiles, and manage account status."
        actions={
          <UserFormDialog
            forcedProfileType="student"
            createLabel="New Student"
            editLabel="Edit Student"
          />
        }
      />

      {/* ─── Search & Status Filter ─────────────────────────────── */}
      <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2" />
          <Input
            placeholder="Search by full name, email, or university ID…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-9 pl-9 text-xs"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 text-xs"
          options={[
            { value: "", label: "All account statuses" },
            { value: "ACTIVE", label: "Active accounts" },
            { value: "PENDING", label: "Pending verification" },
            { value: "SUSPENDED", label: "Suspended" },
            { value: "INACTIVE", label: "Inactive" },
            { value: "LOCKED", label: "Locked" },
          ]}
        />
      </div>

      {/* ─── States ─────────────────────────────────────────────── */}
      {isLoading && (
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {isError && <ErrorState onRetry={() => refetch()} />}

      {!isLoading && !isError && students.length === 0 && (
        <EmptyState
          icon={GraduationCap}
          title="No student records found"
          description={
            search || status
              ? "Try adjusting your search query or clear the status filter."
              : "Create the first student record to get started."
          }
          action={
            search || status ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                  setPage(1);
                }}
                className="text-xs"
              >
                Reset filters
              </Button>
            ) : (
              <UserFormDialog
                forcedProfileType="student"
                createLabel="New Student"
                editLabel="Edit Student"
              />
            )
          }
        />
      )}

      {!isLoading && !isError && students.length > 0 && (
        <div className="bg-card overflow-hidden rounded-xl border shadow-sm">
          <div className="divide-border/60 divide-y">
            {students.map((s) => (
              <Link
                key={s.id}
                href={`/staff/students/${s.id}`}
                className="hover:bg-muted/30 flex items-center gap-3 px-4 py-3 transition-colors"
              >
                <Avatar
                  src={s.avatar || undefined}
                  fallback={
                    s.fullName
                      ? s.fullName.slice(0, 2).toUpperCase()
                      : s.firstName?.[0] ?? "ST"
                  }
                  className="h-9 w-9 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-foreground truncate text-sm font-semibold">
                    {s.fullName ||
                      `${s.firstName} ${s.lastName}`.trim() ||
                      "Unnamed Student"}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {s.universityId || "No university ID"} · {s.email}
                    {s.lastLoginAt ? ` · active ${relativeTime(s.lastLoginAt)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {s.studentProfile && (
                    <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
                      Level {s.studentProfile.currentLevel}
                    </Badge>
                  )}
                  {getStatusBadge(s.status)}
                  <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!isLoading && !isError && students.length > 0 && (
        <Pagination meta={meta} onPageChange={setPage} />
      )}
    </div>
  );
}
