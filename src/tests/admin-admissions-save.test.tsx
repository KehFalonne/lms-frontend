import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  usePlatformSettings: vi.fn(),
  useUpdatePlatformSettings: vi.fn(),
}));

vi.mock("@/components/layout/auth-gate", () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@/features/settings/hooks/useSettings", () => ({
  usePlatformSettings: mocks.usePlatformSettings,
  useUpdatePlatformSettings: mocks.useUpdatePlatformSettings,
  useInstitutionProfile: () => ({ logoUrl: null }),
}));

import SettingsPage from "@/app/(admin)/admin/settings/page";

describe("admin admissions date saving", () => {
  beforeEach(() => {
    mocks.mutateAsync.mockReset().mockResolvedValue({
      success: true,
      data: { updated: ["website.admissions"] },
    });
    mocks.usePlatformSettings.mockReturnValue({
      data: {
        success: true,
        data: {
          settings: [
            {
              key: "website.admissions",
              category: "WEBSITE",
              label: "Application opening date",
              description: "Set the date applications open.",
              value: { applicationOpensAt: "" },
              isPublic: true,
              updatedAt: "",
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useUpdatePlatformSettings.mockReturnValue({
      mutateAsync: mocks.mutateAsync,
      isPending: false,
    });
  });

  it("sends the selected application date in the save request", async () => {
    render(<SettingsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Website" }));
    fireEvent.change(screen.getByLabelText("Applications open on"), {
      target: { value: "2027-09-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mocks.mutateAsync).toHaveBeenCalledWith([
        {
          key: "website.admissions",
          value: { applicationOpensAt: "2027-09-01" },
        },
      ]);
    });
  });

  it("keeps the edit when the server does not confirm saving the setting", async () => {
    mocks.mutateAsync.mockResolvedValue({
      success: true,
      data: { updated: [] },
    });

    render(<SettingsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Website" }));
    fireEvent.change(screen.getByLabelText("Applications open on"), {
      target: { value: "2027-09-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Unsaved preview")).toBeInTheDocument();
    expect(screen.getByLabelText("Applications open on")).toHaveValue("2027-09-01");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });
});
