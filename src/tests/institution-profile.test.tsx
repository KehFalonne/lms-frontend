import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/settings/api/settings.api", () => ({
  getPublicSettings: vi.fn(),
  getPlatformSettings: vi.fn(),
  updatePlatformSettings: vi.fn(),
}));

import {
  AuthInstitutionFooter,
  InstitutionName,
  PlatformName,
} from "@/features/settings/components/institution-profile";
import { getPublicSettings } from "@/features/settings/api/settings.api";

const getPublicSettingsMock = vi.mocked(getPublicSettings);

describe("institution profile settings", () => {
  beforeEach(() => {
    getPublicSettingsMock.mockReset();
    getPublicSettingsMock.mockResolvedValue({
      success: true,
      message: "",
      data: {
        settings: [
          {
            key: "institution.name",
            label: "Institution name",
            value: { name: "Example College" },
          },
          {
            key: "institution.product_name",
            label: "Platform name",
            value: { name: "Campus Portal" },
          },
          {
            key: "institution.session_label",
            label: "Sidebar status label",
            value: { label: "Protected workspace" },
          },
          {
            key: "institution.contact_email",
            label: "Contact email",
            value: { email: "help@example.edu" },
          },
          {
            key: "institution.tagline",
            label: "Tagline",
            value: { text: "Learning for everyone" },
          },
        ],
      },
    });
  });

  it("uses configured name, contact address, and tagline", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <span>
          <InstitutionName />
        </span>
        <span>
          <PlatformName />
        </span>
        <AuthInstitutionFooter />
      </QueryClientProvider>
    );

    expect(await screen.findByText("Example College")).toBeInTheDocument();
    expect(await screen.findByText("Campus Portal")).toBeInTheDocument();
    expect(screen.getByText("Learning for everyone")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ICT Service Desk" })).toHaveAttribute(
      "href",
      "mailto:help@example.edu"
    );
  });
});
