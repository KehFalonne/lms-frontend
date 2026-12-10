import CourseProgressPageClient from "./page-client";

export const instant = false;

export default async function CourseProgressPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <CourseProgressPageClient courseId={courseId} />;
}
