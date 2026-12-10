import type { Metadata } from "next";
import HomePageContent from "./home-page-content";
import { getSiteUrl } from "@/lib/seo";

const title = "Gracious University LMS | Courses, Assessments & Learning Progress";
const description =
  "Access Gracious University courses, learning materials, assessments, feedback, and academic progress through the official learning management system.";
const siteUrl = getSiteUrl();
const socialImage = siteUrl ? new URL("/og-image", siteUrl) : undefined;

export const metadata: Metadata = {
  title,
  description,
  alternates: siteUrl ? { canonical: siteUrl } : undefined,
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "Gracious University",
    ...(siteUrl ? { url: siteUrl } : {}),
    ...(socialImage ? { images: [socialImage] } : {}),
  },
  twitter: {
    card: socialImage ? "summary_large_image" : "summary",
    title,
    description,
    ...(socialImage ? { images: [socialImage] } : {}),
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "CollegeOrUniversity",
  name: "Gracious University",
  alternateName: "GU",
  description,
  ...(siteUrl ? { url: siteUrl.toString() } : {}),
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
        }}
      />
      <HomePageContent />
    </>
  );
}
