"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, MessageSquareText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  getAssignmentPeerReviews,
  submitPeerReview,
  type LecturerPeerReview,
  type PeerReviewTask,
} from "@/features/assignments/api/assignments.api";
import { downloadFile } from "@/features/files/api/files.api";
import { formatDateTime } from "@/lib/utils/format";
import { normalizeError } from "@/lib/api/errors";
import { toast } from "sonner";

export function PeerReviewPanel({ assignmentId }: { assignmentId: string }) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const query = useQuery({
    queryKey: ["assignment-peer-reviews", assignmentId],
    queryFn: () => getAssignmentPeerReviews(assignmentId),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
  const submit = useMutation({
    mutationFn: ({ reviewId, feedback }: { reviewId: string; feedback: string }) =>
      submitPeerReview(reviewId, feedback),
    onSuccess: () => {
      toast.success("Peer feedback saved");
      void queryClient.invalidateQueries({
        queryKey: ["assignment-peer-reviews", assignmentId],
      });
    },
    onError: (error) => toast.error(normalizeError(error).message),
  });

  const data = query.data?.data;
  if (query.isLoading) return <Skeleton className="h-32 w-full rounded-2xl" />;
  if (query.isError) {
    return <ErrorState onRetry={() => void query.refetch()} />;
  }
  if (!data?.enabled) return null;

  const deadline = formatDateTime(data.dueAt);
  if (data.isLecturer) {
    const reviews = data.reviews as LecturerPeerReview[];
    return (
      <Card>
        <CardHeader>
          <CardTitle>Peer feedback overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-muted-foreground text-xs">Review deadline: {deadline}</p>
          {reviews.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No peer reviews have been generated yet.
            </p>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="border-border rounded-lg border p-3">
                <p className="text-muted-foreground text-xs">
                  Reviewer: {review.reviewerName} · Submission by{" "}
                  {review.submissionStudent}
                </p>
                <p className="mt-2 text-sm whitespace-pre-line">
                  {review.feedback || "Feedback not submitted yet."}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    );
  }

  const reviews = data.reviews as PeerReviewTask[];
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Anonymous peer reviews</CardTitle>
          <Badge variant="outline">Due {deadline}</Badge>
        </div>
        <p className="text-muted-foreground text-xs">
          Review each classmate’s work constructively. Your identity is hidden, and your
          comments do not change anyone’s grade.
        </p>
        {data.isClosed && (
          <p className="text-muted-foreground text-xs">
            The peer-review period has ended. You can still read feedback on your
            submission below.
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {reviews.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {data.isClosed
              ? "The peer-review period has ended."
              : !data.isOpen
                ? `Reviews open after ${formatDateTime(data.opensAt)}.`
                : "No eligible peer submissions were available for review."}
          </p>
        ) : (
          reviews.map((review, index) => {
            const feedback = drafts[review.id] ?? review.feedback;
            return (
              <section key={review.id} className="border-border rounded-xl border p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <MessageSquareText className="text-primary h-4 w-4" aria-hidden />
                  Classmate submission {index + 1}
                </h3>
                {review.textContent && (
                  <p className="bg-muted/40 mt-3 rounded-lg p-3 text-sm whitespace-pre-line">
                    {review.textContent}
                  </p>
                )}
                {review.files.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {review.files.map((file) => (
                      <li
                        key={file.fileId}
                        className="border-border flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
                      >
                        <span className="truncate text-sm">{file.originalName}</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void downloadFile(file.fileId, file.originalName)
                          }
                        >
                          <Download className="mr-1 h-3.5 w-3.5" />
                          Open
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <label className="mt-4 block text-sm font-medium">
                  Constructive feedback
                  <Textarea
                    className="mt-1.5"
                    rows={4}
                    maxLength={5000}
                    value={feedback}
                    disabled={data.isClosed}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [review.id]: event.target.value,
                      }))
                    }
                    placeholder="Share one strength and one suggestion."
                  />
                </label>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground text-xs">
                    At least 10 characters
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      data.isClosed || feedback.trim().length < 10 || submit.isPending
                    }
                    loading={submit.isPending}
                    onClick={() =>
                      submit.mutate({ reviewId: review.id, feedback: feedback.trim() })
                    }
                  >
                    {data.isClosed
                      ? "Deadline passed"
                      : review.submittedAt
                        ? "Update feedback"
                        : "Submit feedback"}
                  </Button>
                </div>
              </section>
            );
          })
        )}
        {data.receivedFeedback.length > 0 && (
          <section className="border-border border-t pt-4">
            <h3 className="text-sm font-semibold">Feedback on your submission</h3>
            <p className="text-muted-foreground mt-1 text-xs">
              Peer identities are not shown.
            </p>
            <ul className="mt-3 space-y-2">
              {data.receivedFeedback.map((received, index) => (
                <li
                  key={`${received.submittedAt}-${index}`}
                  className="bg-muted/40 rounded-lg p-3 text-sm whitespace-pre-line"
                >
                  {received.feedback}
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
