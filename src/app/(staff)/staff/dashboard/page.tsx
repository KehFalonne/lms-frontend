"use client";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutDashboard,
  User,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { AuthGate } from "@/components/layout/auth-gate";
import { GlassCard, PanelHeader } from "@/components/ui/glass-card";
import { QuickLink } from "@/components/ui/quick-link";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { listUsers } from "@/features/admin/api/admin.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCourseOfferings } from "@/features/courses/hooks/useOfferings";
import { useStaffPendingEnrollments } from "@/features/courses/hooks/useEnrollments";
import { primaryRoleLabel } from "@/lib/constants/routes";

export default function StaffDashboardPage() {
  return (
    <AuthGate requireStaff>
      <DashboardContent />
    </AuthGate>
  );
}

function DashboardContent() {
  const { user } = useAuth();

  const studentsQ = useQuery({
    queryKey: ["staff-dashboard-students"],
    queryFn: () =>
      listUsers({
        page: 1,
        pageSize: 1,
        profile_type: "student",
      }),
    staleTime: 30_000,
  });

  const offeringsQ = useCourseOfferings({ page: 1, pageSize: 100 });
  const pendingQ = useStaffPendingEnrollments();

  const role = primaryRoleLabel(user?.roles);
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const jobTitle = user?.staffProfile?.jobTitle || "Staff";

  const offerings = offeringsQ.data?.data ?? [];
  const pendingCount = pendingQ.data?.data?.length ?? 0;
  const studentTotal = studentsQ.data?.meta?.total ?? 0;
  const activeOfferings = offerings.filter((o) => o.status === "ACTIVE").length;
  const draftOfferings = offerings.filter((o) => o.status === "DRAFT").length;
  const nearFull = offerings.filter(
    (o) =>
      o.status === "ACTIVE" &&
      o.capacity > 0 &&
      o.enrolledCount / o.capacity >= 0.8
  ).length;
  const fullOfferings = offerings.filter(
    (o) => o.capacity > 0 && o.enrolledCount >= o.capacity
  ).length;
  const totalEnrolled = offerings.reduce((sum, o) => sum + (o.enrolledCount || 0), 0);
  const statsLoading = studentsQ.isLoading || offeringsQ.isLoading;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ─── Welcome hero ─────────────────────────────────────────── */}
      <section className="border-primary/10 text-foreground relative overflow-hidden rounded-2xl border bg-[linear-gradient(135deg,hsl(221_83%_53%/0.08)_0%,hsl(215_90%_60%/0.12)_52%,hsl(226_72%_44%/0.08)_100%)] p-5 shadow-[0_30px_70px_-32px_hsl(221_83%_30%/0.18)] sm:p-7 dark:border-white/10 dark:bg-[linear-gradient(135deg,hsl(226_58%_15%)_0%,hsl(221_72%_28%)_55%,hsl(215_90%_46%)_125%)] dark:text-white dark:shadow-[0_30px_70px_-32px_hsl(221_83%_30%/0.65)]">
        <svg
          aria-hidden
          className="text-primary/10 pointer-events-none absolute -top-20 -right-16 h-72 w-72 dark:text-white/10"
          viewBox="0 0 240 240"
          fill="none"
        >
          <circle cx="240" cy="0" r="150" stroke="currentColor" strokeWidth="22" />
          <circle
            cx="240"
            cy="0"
            r="80"
            stroke="currentColor"
            strokeWidth="14"
            strokeDasharray="2 8"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_auto] md:gap-8">
          <div className="min-w-0">
            <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase dark:text-sky-200/80">
              <span aria-hidden className="bg-primary/40 h-px w-6 dark:bg-sky-300/50" />
              Staff workspace
            </p>
            <h1 className="mt-2.5 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl lg:text-4xl">
              {greeting}, {user?.firstName ?? "there"}.
            </h1>
            <p className="text-muted-foreground mt-2.5 max-w-md text-sm leading-6 dark:text-sky-100/85">
              Welcome to your staff portal. Operational tools for your day-to-day
              work — enrollment processing, student records and course offering
              administration.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/staff/enrollments"
                className="text-primary inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold shadow-[0_14px_30px_-12px_rgba(255,255,255,0.45)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
              >
                Process enrollments
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/profile"
                className="border-primary/20 bg-primary/5 text-foreground hover:bg-primary/10 hover:text-primary focus-visible:ring-primary/40 inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium backdrop-blur-sm transition-colors focus-visible:outline-none dark:border-white/20 dark:bg-white/5 dark:text-sky-100 dark:ring-white/15 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:ring-white/40"
              >
                My profile
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4 justify-self-start md:flex-col md:gap-2 md:justify-self-end md:text-center">
            <span className="bg-primary/10 text-primary ring-primary/20 flex h-24 w-24 items-center justify-center rounded-2xl ring-1 sm:h-28 sm:w-28">
              <Building2 className="h-10 w-10" aria-hidden />
            </span>
            <div>
              <p className="text-foreground text-xs font-semibold md:text-[11px] dark:text-sky-100/80">
                {jobTitle}
              </p>
              <p className="text-muted-foreground text-[10px] dark:text-sky-200/60">
                {user?.staffProfile?.staffNumber ?? "Staff member"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Live stats ───────────────────────────────────────────── */}
      {statsLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={GraduationCap}
            tone="primary"
            label="Students"
            value={studentTotal}
            caption="Registered student records"
          />
          <StatCard
            icon={BookOpen}
            tone="success"
            label="Active offerings"
            value={activeOfferings}
            caption={`${draftOfferings} still in draft`}
          />
          <StatCard
            icon={Users}
            tone="info"
            label="Active enrollments"
            value={totalEnrolled}
            caption="Seats filled across offerings"
          />
          <StatCard
            icon={Users}
            tone="warning"
            label="Near capacity"
            value={nearFull}
            caption="Active offerings at ≥80% full"
            urgent={nearFull > 0}
            pulse={nearFull > 0}
          />
        </div>
      )}

      {/* ─── Needs attention ─────────────────────────────────────── */}
      <GlassCard>
        <PanelHeader icon={AlertTriangle} tone="warning" title="Needs attention" />
        <div className="space-y-2 p-4">
          {pendingCount === 0 && fullOfferings === 0 ? (
            <p className="text-muted-foreground flex items-center gap-2 text-xs">
              <CheckCircle2 className="text-success h-4 w-4 shrink-0" />
              All clear — no pending enrollment requests or full offerings.
            </p>
          ) : (
            <>
              {pendingCount > 0 && (
                <Link
                  href="/staff/enrollments"
                  className="hover:border-warning/50 bg-warning/5 flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-xs transition-colors focus-visible:ring-warning/40 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Clock className="text-warning h-4 w-4 shrink-0" />
                    <span className="text-foreground truncate font-medium">
                      {pendingCount} pending enrollment request
                      {pendingCount === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="text-primary shrink-0 text-[11px] font-semibold">
                    Review →
                  </span>
                </Link>
              )}
              {fullOfferings > 0 && (
                <Link
                  href="/staff/offerings"
                  className="hover:border-danger/50 bg-danger/5 flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-xs transition-colors focus-visible:ring-danger/40 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AlertTriangle className="text-danger h-4 w-4 shrink-0" />
                    <span className="text-foreground truncate font-medium">
                      {fullOfferings} offering{fullOfferings === 1 ? "" : "s"} at or
                      over capacity
                    </span>
                  </span>
                  <span className="text-primary shrink-0 text-[11px] font-semibold">
                    Review →
                  </span>
                </Link>
              )}
            </>
          )}
        </div>
      </GlassCard>

      {/* ─── Quick links ──────────────────────────────────────────── */}
      <GlassCard>
        <PanelHeader icon={LayoutDashboard} tone="primary" title="Quick links" />
        <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 sm:gap-2.5">
          <QuickLink
            href="/staff/dashboard"
            label="Home"
            icon={LayoutDashboard}
            accent="bg-primary/10 text-primary ring-primary/20"
          />
          <QuickLink
            href="/notifications"
            label="Notifications"
            icon={Bell}
            accent="bg-success/10 text-success ring-success/20"
          />
          <QuickLink
            href="/profile"
            label="Profile"
            icon={User}
            accent="bg-muted text-muted-foreground ring-border"
          />
          <QuickLink
            href="/calendar"
            label="Calendar"
            icon={CalendarDays}
            accent="bg-info/10 text-info ring-info/20"
          />
        </div>
      </GlassCard>

      {/* ─── Staff modules ───────────────────────────────────────── */}
      <GlassCard>
        <PanelHeader icon={Users} tone="info" title="Your staff modules" />
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <ModuleLink
            href="/staff/enrollments"
            icon={Users}
            title="Enrollment Processing"
            description="Enroll, withdraw, and review students across course offerings."
          />
          <ModuleLink
            href="/staff/students"
            icon={GraduationCap}
            title="Student Records"
            description="Browse the student register and manage account status."
          />
          <ModuleLink
            href="/staff/offerings"
            icon={BookOpen}
            title="Course Offerings"
            description="Create, edit, and progress scheduled sections through their lifecycle."
          />
        </div>
      </GlassCard>

      <p className="text-muted-foreground/80 text-center text-[10px] tracking-[0.2em] uppercase">
        {role} · GU-LMS
      </p>
    </div>
  );
}

function ModuleLink({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: typeof LayoutDashboard;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="bg-surface/60 border-border hover:border-primary/40 group rounded-xl border p-4 transition-colors focus-visible:ring-primary/40 focus-visible:ring-2 focus-visible:outline-none"
    >
      <span className="bg-primary/10 text-primary ring-primary/20 flex h-10 w-10 items-center justify-center rounded-xl ring-1">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="group-hover:text-primary mt-3 flex items-center gap-1.5 text-sm font-semibold transition-colors">
        {title}
        <ArrowUpRight
          className="text-primary h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden
        />
      </p>
      <p className="text-muted-foreground mt-1 text-xs leading-5">{description}</p>
    </Link>
  );
}
