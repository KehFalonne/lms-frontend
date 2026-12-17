import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { privatePageMetadata } from "@/lib/seo";
import { WebSocketProvider } from "@/websocket/ws-provider";

export const instant = false;
export const metadata: Metadata = privatePageMetadata;

export default function InvigilatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <WebSocketProvider>
      <DashboardShell>{children}</DashboardShell>
    </WebSocketProvider>
  );
}
