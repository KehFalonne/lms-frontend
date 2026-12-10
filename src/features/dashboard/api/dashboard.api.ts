import { get } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";

export type StudentDashboardData = {
  stats: {
    enrolledCourses: number;
    pendingAssignments: number;
    upcomingAssessments: number;
    unreadNotifications: number;
    averageGrade: string | null;
  };
  upcomingDeadlines: {
    id: string;
    kind: string;
    title: string;
    courseOfferingId: string;
    courseCode: string;
    courseName: string;
    dueAt: string | null;
  }[];
  recentActivity: {
    eventType: string;
    contentType: string | null;
    courseCode: string | null;
    courseName: string | null;
    contentTitle: string | null;
    occurredAt: string;
  }[];
  progress: {
    courseOfferingId: string;
    percentage: string;
    masteryPercentage: string;
    assessmentAverage: string | null;
    completed: number;
    total: number;
  }[];
  insights: {
    currentStreakDays: number;
    engagedSeconds7d: number;
  };
};

export async function getStudentDashboard() {
  return get<ApiResponse<StudentDashboardData>>("/dashboards/student/");
}

export type MyCourseProgress = {
  completionPercent: string;
  masteryPercentage: string;
  assessmentAverage: string | null;
  insights: { currentStreakDays: number; engagedSeconds7d: number };
  monthlyActivity: { month: string; events: number; completions: number }[];
  scoreHistory: {
    assessmentId: string;
    title: string;
    percentage: number;
    submittedAt: string | null;
  }[];
  moduleBreakdown: {
    moduleId: string;
    title: string;
    position: number;
    itemCount: number;
    completedCount: number;
    completionPercent: number;
  }[];
};

export async function getMyCourseProgress(offeringId: string) {
  return get<ApiResponse<MyCourseProgress>>(
    `/course-offerings/${offeringId}/my-progress/`
  );
}
