"use client";

import { useQuery } from "@tanstack/react-query";

import { getStudentDashboard } from "../api/dashboard.api";

export function useStudentDashboard() {
  return useQuery({
    queryKey: ["student-dashboard"],
    queryFn: getStudentDashboard,
    staleTime: 60_000,
  });
}
