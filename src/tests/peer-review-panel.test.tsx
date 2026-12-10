import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/assignments/api/assignments.api", () => ({
  getAssignmentPeerReviews: vi.fn(),
  submitPeerReview: vi.fn(),
}));

import {
  getAssignmentPeerReviews,
  submitPeerReview,
} from "@/features/assignments/api/assignments.api";
import { PeerReviewPanel } from "@/features/assignments/components/peer-review-panel";

const getPeerReviewsMock = vi.mocked(getAssignmentPeerReviews);
const submitPeerReviewMock = vi.mocked(submitPeerReview);

describe("peer review panel", () => {
  beforeEach(() => {
    getPeerReviewsMock.mockReset();
    submitPeerReviewMock.mockReset();
    getPeerReviewsMock.mockResolvedValue({
      success: true,
      message: "",
      data: {
        enabled: true,
        isLecturer: false,
        isOpen: true,
        isClosed: false,
        opensAt: "2026-12-01T00:00:00Z",
        dueAt: "2026-12-16T00:00:00Z",
        reviews: [
          {
            id: "review-1",
            submissionId: "submission-1",
            textContent: "An anonymous essay.",
            files: [],
            feedback: "",
            submittedAt: null,
          },
        ],
        receivedFeedback: [],
      },
    });
    submitPeerReviewMock.mockResolvedValue({
      success: true,
      message: "",
      data: {
        id: "review-1",
        submissionId: "submission-1",
        textContent: "An anonymous essay.",
        files: [],
        feedback: "Clear argument with useful examples.",
        submittedAt: "2026-12-09T00:00:00Z",
      },
    });
  });

  it("shows anonymous submission content and submits feedback", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <PeerReviewPanel assignmentId="assignment-1" />
      </QueryClientProvider>
    );

    expect(await screen.findByText("An anonymous essay.")).toBeInTheDocument();
    const feedback = screen.getByLabelText("Constructive feedback");
    fireEvent.change(feedback, {
      target: { value: "Clear argument with useful examples." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit feedback" }));

    await waitFor(() => {
      expect(submitPeerReviewMock).toHaveBeenCalledWith(
        "review-1",
        "Clear argument with useful examples."
      );
    });
  });
});
