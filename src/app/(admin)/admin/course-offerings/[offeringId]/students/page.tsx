import { AdminOfferingRoster } from "./admin-offering-roster";

export default async function AdminOfferingStudentsPage({
  params,
}: {
  params: Promise<{ offeringId: string }>;
}) {
  const { offeringId } = await params;
  return <AdminOfferingRoster offeringId={offeringId} />;
}
