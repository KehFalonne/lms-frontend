import type { Metadata } from "next";

export function getSiteUrl(): URL | undefined {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return configuredUrl ? new URL(configuredUrl) : undefined;
}

export const privatePageMetadata: Metadata = {
  robots: { index: false, follow: false },
};
