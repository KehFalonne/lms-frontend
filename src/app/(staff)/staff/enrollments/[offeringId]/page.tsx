import { StaffOfferingRoster } from "./staff-offering-roster";

export default async function StaffOfferingRosterPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const { offeringId } = await params;
  return <StaffOfferingRoster offeringId={offeringId} />;
}
