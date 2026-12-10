import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";
import { WebSocketProvider } from "@/websocket/ws-provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "Gracious University LMS",
    template: "%s | Gracious University",
  },
  description:
    "The official Gracious University learning management system for courses, assessments, academic resources, and student progress.",
  applicationName: "GU-LMS",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Gracious University",
    ...(siteUrl ? { images: [new URL("/og-image", siteUrl)] } : {}),
  },
  twitter: { card: siteUrl ? "summary_large_image" : "summary" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen font-sans">
        <ThemeProvider>
          <QueryProvider>
            <WebSocketProvider>
              {children}
              <Toaster
                position="top-right"
                richColors
                closeButton
                visibleToasts={3}
                toastOptions={{
                  className: "sm:max-w-md",
                }}
                style={
                  {
                    // On very small screens, fit within safe areas
                  }
                }
              />
            </WebSocketProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
