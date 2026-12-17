import type { MetadataRoute } from "next";

const privateRoutePrefixes = [
  "/",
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
  return {
    rules: { userAgent: "*", disallow: privateRoutePrefixes },
  };
}
