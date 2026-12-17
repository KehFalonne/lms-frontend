"use client";

import Image from "next/image";
import { GraduationCap } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Official GU-LMS mark — circular gradient fallback with inner highlight,
 * matching the landing and auth brand lockups.
 */
export function BrandMark({
  size = "md",
  className,
  logoUrl,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
  logoUrl?: string | null;
}) {
  const dims =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
        ? "h-12 w-12"
        : "h-9 w-9";
  const logoDims =
    size === "sm"
      ? "h-8 w-8 rounded-full"
      : size === "lg"
        ? "h-14 w-14 rounded-full"
        : "h-10 w-10 rounded-full";
  const icon = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const showLogo = Boolean(logoUrl && logoUrl !== failedLogoUrl);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        showLogo
          ? "overflow-hidden bg-transparent"
          : "bg-[linear-gradient(140deg,hsl(221_83%_53%)_0%,hsl(215_90%_60%)_52%,hsl(226_72%_44%)_100%)] shadow-[0_10px_22px_-10px_hsl(221_83%_53%/0.6)] ring-1 ring-white/40 dark:ring-white/15",
        showLogo ? logoDims : dims,
        className
      )}
      aria-hidden
    >
      {showLogo ? (
        <Image
          src={logoUrl ?? ""}
          alt=""
          fill
          unoptimized
          sizes={size === "lg" ? "48px" : size === "md" ? "36px" : "28px"}
          className="rounded-full object-contain"
          onError={() => setFailedLogoUrl(logoUrl ?? null)}
        />
      ) : (
        <>
          <span
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(120%_90%_at_30%_18%,rgba(255,255,255,0.45),transparent_55%)]"
            aria-hidden
          />
          <GraduationCap className={cn("relative text-white", icon)} strokeWidth={1.7} />
        </>
      )}
    </span>
  );
}
