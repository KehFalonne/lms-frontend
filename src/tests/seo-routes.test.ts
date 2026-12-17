import { afterEach, describe, expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { privatePageMetadata } from "@/lib/seo";

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  }
});

describe("SEO routes", () => {
  it("keeps public university pages out of the Blackboard sitemap", () => {
    expect(sitemap()).toEqual([]);
  });

  it("omits canonical sitemap references until the production URL is configured", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;

    expect(sitemap()).toEqual([]);
    expect(robots()).not.toHaveProperty("sitemap");
  });

  it("disallows crawling private routes and marks private layouts noindex", () => {
    const result = robots();
    const rules = result.rules;
    const disallowed = Array.isArray(rules)
      ? rules.flatMap((rule) => rule.disallow ?? [])
      : rules.disallow;

    expect(disallowed).toContain("/admin");
    expect(disallowed).toContain("/courses");
    expect(disallowed).toContain("/");
    expect(privatePageMetadata.robots).toMatchObject({
      index: false,
      follow: false,
    });
  });
});
