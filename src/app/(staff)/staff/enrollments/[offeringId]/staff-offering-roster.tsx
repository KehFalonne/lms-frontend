"use client";

import { AuthGate } from "@/components/layout/auth-gate";
import { OfferingRoster } from "@/features/courses/components/offering-roster";

export function StaffOfferingRoster({ offeringId }: { offeringId: string }) {
  return (
    <AuthGate requireStaff>
      <OfferingRoster
        offeringId={offeringId}
        backHref="/staff/enrollments"
        backLabel="Back to Enrollment Processing"
      />
    </AuthGate>
  );
}
