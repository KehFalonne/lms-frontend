"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Award, CheckCircle2, TrendingUp } from "lucide-react";

import { GlassCard, PanelHeader } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { getMyCourseProgress } from "@/features/dashboard/api/dashboard.api";

const axisStyle = {
  fontSize: 11,
  fill: "hsl(var(--muted-foreground))",
};

const CHART_COLORS = {
  primary: "hsl(var(--primary))",
  muted: "hsl(var(--muted-foreground))",
  grid: "hsl(var(--border))",
  tooltipBg: "hsl(var(--surface))",
  tooltipBorder: "hsl(var(--border))",
  tooltipText: "hsl(var(--foreground))",
};

export default function CourseProgressPage({
  courseId,
}: {
  courseId: string;
}) {
  const query = useQuery({
    queryKey: ["my-course-progress", courseId],
    queryFn: () => getMyCourseProgress(courseId),
    staleTime: 30_000,
  });
  const data = query.data?.data;

  if (query.isLoading) {
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  }
  if (query.isError || !data) {
    return (
      <div className="text-muted-foreground rounded-2xl border p-8 text-center text-sm">
        Could not load your progress for this course.
        {(query.error as Error | undefined)?.message
          ? ` ${String((query.error as Error).message)}`
          : ""}
      </div>
    );
  }

  const completion = Number(data.completionPercent) || 0;
  const mastery = Number(data.masteryPercentage) || 0;
  const monthly = data.monthlyActivity.map((m) => ({
    ...m,
    label: new Date(`${m.month}-02`).toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
    }),
  }));

  return (
    <div className="space-y-5">
      <header>
        <p className="text-primary flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase">
          <span aria-hidden className="bg-primary/50 h-px w-6" />
          My progress
        </p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">
          Your learning progress
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Completion, engagement, and assessment performance for this course.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={CheckCircle2}
          tone="success"
          label="Content completed"
          value={`${Math.round(completion)}%`}
          caption={`${data.moduleBreakdown.reduce((s, m) => s + m.completedCount, 0)} items done`}
          progress={Math.round(completion)}
        />
        <StatCard
          icon={TrendingUp}
          tone="primary"
          label="Mastery"
          value={`${Math.round(mastery)}%`}
          caption="content + assessment blend"
          progress={Math.round(mastery)}
        />
        <StatCard
          icon={Award}
          tone="info"
          label="Assessment avg"
          value={
            data.assessmentAverage !== null
              ? `${Math.round(Number(data.assessmentAverage))}%`
              : "—"
          }
          caption="graded attempts only"
        />
        <StatCard
          icon={Activity}
          tone="warning"
          label="Streak"
          value={`${data.insights.currentStreakDays}d`}
          caption={`${Math.round(data.insights.engagedSeconds7d / 60)}m engaged this week`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <GlassCard>
          <PanelHeader
            icon={Activity}
            tone="primary"
            title="Monthly activity"
            right={
              <span className="text-muted-foreground text-xs">
                last {monthly.length} months
              </span>
            }
          />
          <div className="h-64 p-4">
            {monthly.length === 0 ? (
              <p className="text-muted-foreground flex h-full items-center justify-center text-sm">
                No activity recorded yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={axisStyle} width={32} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                    contentStyle={{
                      background: CHART_COLORS.tooltipBg,
                      border: `1px solid ${CHART_COLORS.tooltipBorder}`,
                      borderRadius: 10,
                      color: CHART_COLORS.tooltipText,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="events" name="Activity" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {monthly.map((m, i) => (
                      <Cell
                        key={i}
                        fill={m.completions > 0 ? CHART_COLORS.primary : CHART_COLORS.muted}
                        fillOpacity={m.completions > 0 ? 0.9 : 0.35}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        <GlassCard>
          <PanelHeader
            icon={Award}
            tone="success"
            title="Assessment scores"
            right={
              <span className="text-muted-foreground text-xs">
                {data.scoreHistory.length} graded
              </span>
            }
          />
          <div className="h-64 p-4">
            {data.scoreHistory.length === 0 ? (
              <p className="text-muted-foreground flex h-full items-center justify-center text-sm">
                No graded assessments yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data.scoreHistory.map((s, i) => ({
                    ...s,
                    index: i + 1,
                    label: s.title.length > 18 ? `${s.title.slice(0, 18)}…` : s.title,
                  }))}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={axisStyle}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={55}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={axisStyle}
                    width={32}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Score"]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.title ?? ""
                    }
                    contentStyle={{
                      background: CHART_COLORS.tooltipBg,
                      border: `1px solid ${CHART_COLORS.tooltipBorder}`,
                      borderRadius: 10,
                      color: CHART_COLORS.tooltipText,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: CHART_COLORS.primary, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <PanelHeader
          icon={CheckCircle2}
          tone="info"
          title="Module breakdown"
        />
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          {data.moduleBreakdown.map((m) => (
            <div
              key={m.moduleId}
              className="border-border/60 rounded-xl border p-3"
            >
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium">{m.title}</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {m.completedCount}/{m.itemCount} · {m.completionPercent}%
                </span>
              </div>
              <div className="bg-muted h-2 overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full transition-[width]"
                  style={{ width: `${m.completionPercent}%` }}
                />
              </div>
            </div>
          ))}
          {data.moduleBreakdown.length === 0 && (
            <p className="text-muted-foreground col-span-2 text-sm">
              No published modules yet.
            </p>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
