import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { privatePageMetadata } from "@/lib/seo";

export const instant = false;
export const metadata: Metadata = privatePageMetadata;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
