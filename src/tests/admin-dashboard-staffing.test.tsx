import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { FullCourseOffering } from "@/features/courses/types/course.types";

const mocks = vi.hoisted(() => ({
  getAdminStats: vi.fn(),
  useAuditLogs: vi.fn(),
  useCourseOfferings: vi.fn(),
  hasPermission: vi.fn(),
}));

vi.mock("@/components/layout/auth-gate", () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@/features/admin/api/admin.api", () => ({
  getAdminStats: mocks.getAdminStats,
}));

vi.mock("@/features/admin/hooks/useAuditLogs", () => ({
  useAuditLogs: mocks.useAuditLogs,
}));

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { firstName: "Ada", roles: ["SUPER_ADMIN"] },
    hasPermission: mocks.hasPermission,
  }),
}));

vi.mock("@/features/courses/hooks/useOfferings", () => ({
  useCourseOfferings: mocks.useCourseOfferings,
}));

vi.mock("@/features/courses/components/offering-instructors-dialog", () => ({
  OfferingInstructorsDialog: ({
    open,
    offering,
  }: {
    open: boolean;
    offering: { course: { code: string } } | null;
  }) =>
    open ? <div role="dialog">Managing staff for {offering?.course.code}</div> : null,
}));

import AdminDashboardPage from "@/app/(admin)/admin/dashboard/page";

function createOffering(id: string, instructorCount: number): FullCourseOffering {
  return {
    id,
    course: {
      id: `course-${id}`,
      code: `CSC ${id}`,
      title: `Course ${id}`,
      description: "",
      credits: 3,
      level: 100,
      courseType: "CORE",
      status: "ACTIVE",
      prerequisiteCount: 0,
    },
    semester: {
      id: "semester-1",
      name: "Semester 1",
      code: "S1",
      sequence: 1,
      startDate: "",
      endDate: "",
      status: "ACTIVE",
      isCurrent: true,
    },
    programme: {
      id: "programme-1",
      code: "CS",
      name: "Computer Science",
      degreeType: "BACHELOR",
      durationYears: 4,
    },
    eligibleProgrammes: [],
    section: "A",
    capacity: 100,
    status: "ACTIVE",
    publishedAt: null,
    enrolledCount: 0,
    instructorCount,
    instructors: Array.from({ length: instructorCount }, (_, index) => ({
      id: `instructor-${index}`,
      fullName: `Instructor ${index + 1}`,
      teachingRole: "INSTRUCTOR",
    })),
    createdAt: "",
    updatedAt: "",
  };
}

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AdminDashboardPage />
    </QueryClientProvider>
  );
}

describe("Admin dashboard staffing", () => {
  beforeEach(() => {
    mocks.getAdminStats.mockResolvedValue({
      data: {
        students: 10,
        staff: 2,
        activeCourses: 2,
        activeProgrammes: 1,
      },
    });
    mocks.useAuditLogs.mockReturnValue({
      data: { data: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useCourseOfferings.mockReturnValue({
      data: {
        data: [createOffering("101", 0), createOffering("102", 2)],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.hasPermission.mockReturnValue(true);
  });

  it("shows staffing status and opens the instructor manager for an offering", async () => {
    const user = userEvent.setup();
    renderDashboard();

    expect(screen.getByText("Unstaffed")).toBeInTheDocument();
    expect(screen.getByText("Needs an instructor")).toBeInTheDocument();
    expect(screen.getByText("Staffed")).toBeInTheDocument();
    expect(screen.getByText("2 instructors assigned")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Manage staff for CSC 101 A" }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Managing staff for CSC 101");
  });

  it("keeps staffing status visible but hides management controls without permission", () => {
    mocks.hasPermission.mockReturnValue(false);
    renderDashboard();

    expect(screen.getByText("Unstaffed")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Manage staff/ })
    ).not.toBeInTheDocument();
  });

  it("limits the dashboard preview to five offerings and links to the full list", () => {
    mocks.useCourseOfferings.mockReturnValue({
      data: {
        data: Array.from({ length: 6 }, (_, index) =>
          createOffering(String(101 + index), 0)
        ),
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(screen.getByText("Course 105")).toBeInTheDocument();
    expect(screen.queryByText("Course 106")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage offerings" })).toHaveAttribute(
      "href",
      "/admin/course-offerings"
    );
  });
});
