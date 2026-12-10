"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  applyCAInvigilatorAction,
  generateAccessCode,
  getCAMonitoring,
  getCASessions,
} from "../api/assessments.api";

export function useCASessions() {
  return useQuery({
    queryKey: ["ca-sessions"],
    queryFn: getCASessions,
    staleTime: 15_000,
  });
}

export function useCAMonitoring(assessmentId: string) {
  return useQuery({
    queryKey: ["ca-monitoring", assessmentId],
    queryFn: () => getCAMonitoring(assessmentId),
    refetchInterval: 10_000,
  });
}

export function useGenerateAccessCode(assessmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => generateAccessCode(assessmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ca-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["ca-monitoring", assessmentId] });
    },
  });
}

export function useCAInvigilatorAction(assessmentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      attemptId,
      action,
      message,
    }: {
      attemptId: string;
      action:
        | "MESSAGE"
        | "PAUSE"
        | "RESUME"
        | "FORCE_SUBMIT"
        | "TERMINATE"
        | "RESET_LOCKDOWN";
      message?: string;
    }) => applyCAInvigilatorAction(assessmentId, attemptId, action, message),
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: ["ca-monitoring", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["ca-sessions"] });
      if (variables.action === "FORCE_SUBMIT") {
        toast.success("Attempt submitted for grading.");
      } else if (variables.action === "MESSAGE") {
        toast.success("Message sent to student.");
      }
    },
  });
}
