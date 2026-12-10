"use client";

import { AuthGate } from "@/components/layout/auth-gate";
import { OfferingRoster } from "@/features/courses/components/offering-roster";

export function AdminOfferingRoster({ offeringId }: { offeringId: string }) {
  return (
    <AuthGate requiredPermission="enrollments.view">
      <OfferingRoster offeringId={offeringId} backHref="/admin/course-offerings" />
    </AuthGate>
  );
}
