"use client";

import { ShieldCheck } from "lucide-react";

import { useInstitutionProfile } from "../hooks/useSettings";

export function InstitutionName() {
  const { name } = useInstitutionProfile();
  return name ?? "Gracious University";
}

export function PlatformName() {
  const { productName } = useInstitutionProfile();
  return productName ?? "GU-LMS";
}

export function AuthInstitutionFooter() {
  const { name, contactEmail, productName, tagline } = useInstitutionProfile();
  const institutionName = name ?? "Gracious University";
  const platformName = productName ?? "GU-LMS";

  return (
    <>
      <p className="text-muted-foreground flex items-center gap-2 text-[11px] font-medium">
        <ShieldCheck className="text-success h-3.5 w-3.5" aria-hidden />
        Secured institutional sign-in
        {contactEmail && (
          <>
            <span aria-hidden className="bg-border h-1 w-1 rounded-full" />
            <a
              href={`mailto:${contactEmail}`}
              className="hover:text-foreground transition-colors hover:underline"
            >
              ICT Service Desk
            </a>
          </>
        )}
      </p>
      <p className="text-muted-foreground/70 text-center text-[10px] tracking-[0.18em] uppercase">
        {tagline ?? `${institutionName} · ${platformName}`}
      </p>
    </>
  );
}
