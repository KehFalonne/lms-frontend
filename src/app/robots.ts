import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const privateRoutePrefixes = [
  "/admin",
  "/lecturer",
  "/staff",
  "/invigilator",
  "/courses",
  "/assessments",
  "/assignments",
  "/calendar",
  "/course-registration",
  "/dashboard",
  "/grades",
  "/notifications",
  "/profile",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: privateRoutePrefixes,
    },
    ...(siteUrl ? { sitemap: new URL("/sitemap.xml", siteUrl).toString() } : {}),
  };
}
