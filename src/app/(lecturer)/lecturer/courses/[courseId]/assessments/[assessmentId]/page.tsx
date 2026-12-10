"use client";
import { use } from "react";

import { AuthGate } from "@/components/layout/auth-gate";
import { AssessmentBuilder } from "@/features/assessments/components/assessment-builder";

export default function LecturerAssessmentDetailPage({
  params,
}: {
  params: Promise<{ courseId: string; assessmentId: string }>;
}) {
  const { courseId, assessmentId } = use(params);

  return (
    <AuthGate requiredPermission="assessments.view">
      <AssessmentBuilder
        courseId={courseId}
        assessmentId={assessmentId}
        basePath={`/lecturer/courses/${courseId}/assessments`}
        publishScope="own"
        showCaPanels={false}
      />
    </AuthGate>
  );
}

