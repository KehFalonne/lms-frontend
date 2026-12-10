"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  Hash,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { AuthGate } from "@/components/layout/auth-gate";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/features/admin/api/admin.api";
import { UserFormDialog } from "@/features/admin/components/user-form-dialog";
import type { AdminUser } from "@/features/admin/types/admin.types";
import {
  useActivateUser,
  useDeactivateUser,
  useResetUserPassword,
} from "@/features/admin/hooks/useAdminUsers";
import {
  useStudentEnrollments,
  useStudentGradesSummary,
} from "@/features/courses/hooks/useEnrollments";
import { get } from "@/lib/api/client";
import { formatDate, formatDateTime } from "@/lib/utils/format";
import type { ApiResponse } from "@/types/api.types";

interface ProgrammeOption {
  id: string;
  code: string;
  name: string;
}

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

function getProfileStatusBadge(status: string) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">Active</Badge>;
    case "GRADUATED":
      return <Badge variant="info">Graduated</Badge>;
    case "On_LEAVE":
      return <Badge variant="warning">On Leave</Badge>;
    case "SUSPENDED":
      return <Badge variant="danger">Suspended</Badge>;
    case "WITHDRAWN":
      return <Badge variant="outline">Withdrawn</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getEnrollmentBadge(status: string) {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="success">Active</Badge>;
    case "PENDING":
      return <Badge variant="warning">Pending</Badge>;
    case "WITHDRAWN":
      return <Badge variant="danger">Withdrawn</Badge>;
    case "COMPLETED":
      return <Badge variant="info">Completed</Badge>;
    case "SUSPENDED":
      return <Badge variant="danger">Suspended</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function getLetterBadge(grade: string) {
  switch (grade) {
    case "A":
    case "B":
      return <Badge variant="success">{grade}</Badge>;
    case "C":
    case "D":
      return <Badge variant="info">{grade}</Badge>;
    case "E":
      return <Badge variant="warning">{grade}</Badge>;
    case "F":
      return <Badge variant="danger">{grade}</Badge>;
    default:
      return <Badge variant="outline">{grade}</Badge>;
  }
}

export default function StaffStudentDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  return (
    <Suspense fallback={<StudentDetailLoading />}>
      <StaffStudentDetailRoute params={params} />
    </Suspense>
  );
}

function StaffStudentDetailRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = use(params);

  return (
    <AuthGate requireStaff>
      <StudentDetailContent userId={userId} />
    </AuthGate>
  );
}

function StudentDetailLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function StudentDetailContent({ userId }: { userId: string }) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["staff-student-detail", userId],
    queryFn: () => getUser(userId),
    staleTime: 30_000,
  });

  const { data: programmesData } = useQuery({
    queryKey: ["staff-programmes-options"],
    queryFn: () => get<ApiResponse<ProgrammeOption[]>>("/programmes/"),
  });

  const enrollmentsQ = useStudentEnrollments(userId);
  const gradesQ = useStudentGradesSummary(userId);

  const activate = useActivateUser();
  const deactivate = useDeactivateUser();
  const resetPassword = useResetUserPassword(userId);

  const [resetOpen, setResetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");

  const student = data?.data ?? null;
  const programmes = programmesData?.data ?? [];
  const profileProgrammeId = student?.studentProfile?.programmeId ?? null;
  const programme = profileProgrammeId
    ? programmes.find((p) => p.id === profileProgrammeId)
    : null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !student) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Student record not found"
          description="Could not load this student. They may have been removed."
          onRetry={() => refetch()}
        />
        <div className="flex justify-center">
          <Link href="/staff/students">
            <Button variant="outline">Back to Student Records</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Breadcrumb & Top Bar ──────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/staff/students"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Student Records</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <UserFormDialog
            user={student}
            forcedProfileType="student"
            createLabel="New Student"
            editLabel="Edit Student"
          />
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={() => {
              setNewPassword("");
              setPasswordConfirmation("");
              setResetOpen(true);
            }}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset Password
          </Button>
          {student.status !== "ACTIVE" && (
            <Button
              size="sm"
              variant="outline"
              className="text-success hover:bg-success/10 h-8 gap-1.5 text-xs"
              onClick={() => activate.mutate(student.id)}
              loading={activate.isPending}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Activate Account
            </Button>
          )}
          {student.status === "ACTIVE" && (
            <Button
              size="sm"
              variant="outline"
              className="text-danger hover:bg-danger/10 h-8 gap-1.5 text-xs"
              onClick={() => {
                if (
                  confirm(
                    `Deactivate ${student.fullName || student.email}'s account? They will no longer be able to sign in.`
                  )
                ) {
                  deactivate.mutate(student.id);
                }
              }}
              loading={deactivate.isPending}
            >
              <UserX className="h-3.5 w-3.5" />
              Deactivate Account
            </Button>
          )}
        </div>
      </div>

      {/* ── User Card ─────────────────────────────────────────────── */}
      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-sm">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar
              src={student.avatar || undefined}
              fallback={
                student.fullName
                  ? student.fullName.slice(0, 2).toUpperCase()
                  : student.firstName?.[0] ?? "ST"
              }
              className="h-14 w-14 text-lg"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-foreground text-lg font-bold">
                  {student.fullName ||
                    `${student.firstName} ${student.lastName}`.trim() ||
                    "Unnamed Student"}
                </h2>
                {getStatusBadge(student.status)}
                {student.emailVerifiedAt && (
                  <Badge variant="outline" className="text-[10px]">
                    <BadgeCheck className="mr-1 h-3 w-3" />
                    Verified
                  </Badge>
                )}
              </div>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {student.email}
                </span>
                {student.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {student.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="border-border/40 grid gap-3 border-t pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-0.5">
              <p className="text-muted-foreground flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5" />
                University ID
              </p>
              <p className="text-foreground font-mono font-semibold">
                {student.universityId || "—"}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Last Login
              </p>
              <p className="text-foreground font-semibold">
                {student.lastLoginAt ? formatDateTime(student.lastLoginAt) : "Never"}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-muted-foreground flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                Account Created
              </p>
              <p className="text-foreground font-semibold">
                {formatDate(student.createdAt)}
              </p>
            </div>
            <div className="space-y-0.5">
              <p className="text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                System Access
              </p>
              <p className="text-foreground font-semibold">
                {student.isActive ? "Enabled" : "Disabled"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Student Profile Card ──────────────────────────────────── */}
      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <GraduationCap className="text-primary h-4 w-4" />
            Academic Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          {student.studentProfile ? (
            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Matricule Number</p>
                <p className="text-foreground font-mono font-semibold">
                  {student.studentProfile.matriculeNumber || "—"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Programme</p>
                <p className="text-foreground font-semibold">
                  {programme
                    ? `${programme.code} — ${programme.name}`
                    : "Not assigned"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Current Level</p>
                <p className="text-foreground font-semibold">
                  {student.studentProfile.currentLevel}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Admission Year</p>
                <p className="text-foreground font-semibold">
                  {student.studentProfile.admissionYear}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Admission Date</p>
                <p className="text-foreground font-semibold">
                  {student.studentProfile.admissionDate
                    ? formatDate(student.studentProfile.admissionDate)
                    : "—"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Profile Status</p>
                {getProfileStatusBadge(student.studentProfile.status)}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">
              This user has no student profile on record. Use Edit Student to attach one.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── Enrollment History Card ───────────────────────────────── */}
      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="text-primary h-4 w-4" />
            Enrollment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {enrollmentsQ.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : enrollmentsQ.isError ? (
            <p className="text-muted-foreground text-xs">
              Could not load enrollment history.
            </p>
          ) : (enrollmentsQ.data?.data ?? []).length === 0 ? (
            <p className="text-muted-foreground text-xs">
              No enrollment records yet.
            </p>
          ) : (
            <div className="divide-border/60 overflow-hidden rounded-lg border divide-y">
              {(enrollmentsQ.data?.data ?? []).map((row) => (
                <div
                  key={row.id}
                  className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="course-code bg-primary/10 text-primary ring-primary/20 shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide ring-1">
                      {row.courseOffering.course.code}
                    </span>
                    <div className="min-w-0">
                      <p className="text-foreground truncate text-xs font-semibold">
                        {row.courseOffering.course.title}
                      </p>
                      <p className="text-muted-foreground text-[11px]">
                        Sec {row.courseOffering.section} ·{" "}
                        {row.courseOffering.semester.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-muted-foreground hidden text-[11px] sm:inline">
                      {row.status === "WITHDRAWN" && row.withdrawnAt
                        ? `withdrew ${formatDate(row.withdrawnAt)}`
                        : `since ${formatDate(row.enrolledAt)}`}
                    </span>
                    {getEnrollmentBadge(row.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Results Card ──────────────────────────────────────────── */}
      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Award className="text-primary h-4 w-4" />
            Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          {gradesQ.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : gradesQ.isError ? (
            <p className="text-muted-foreground text-xs">Could not load results.</p>
          ) : (gradesQ.data?.data ?? []).length === 0 ? (
            <p className="text-muted-foreground text-xs">No graded results yet.</p>
          ) : (
            <div className="divide-border/60 overflow-hidden rounded-lg border divide-y">
              {(gradesQ.data?.data ?? []).map((g) => (
                <div
                  key={g.courseOfferingId}
                  className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-foreground truncate text-xs font-semibold">
                      {g.courseCode} — {g.courseTitle}
                    </p>
                    <p className="text-muted-foreground text-[11px]">
                      Sec {g.section} · {g.semester}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-foreground text-xs font-bold">
                      {g.percentage}%
                    </span>
                    {getLetterBadge(g.letterGrade)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={resetOpen}
        onClose={() => !resetPassword.isPending && setResetOpen(false)}
        title="Reset student password"
        description={`Set a new password for ${student.fullName || student.email}.`}
        locked={resetPassword.isPending}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setResetOpen(false)}
              disabled={resetPassword.isPending}
            >
              Cancel
            </Button>
            <Button
              loading={resetPassword.isPending}
              disabled={
                newPassword.length < 8 || newPassword !== passwordConfirmation
              }
              onClick={() =>
                resetPassword.mutate(
                  { password: newPassword, passwordConfirmation },
                  {
                    onSuccess: () => {
                      setResetOpen(false);
                      setNewPassword("");
                      setPasswordConfirmation("");
                    },
                  }
                )
              }
            >
              Reset password
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">New password</label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Confirm password</label>
            <Input
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
            />
            {passwordConfirmation && newPassword !== passwordConfirmation && (
              <p className="text-danger mt-1 text-xs">Passwords do not match.</p>
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
