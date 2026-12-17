"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getPlatformSettings,
  getPublicSettings,
  updatePlatformSettings,
} from "../api/settings.api";
import { setFileSizeLimitMB } from "@/features/files/api/files.api";
import { normalizeError } from "@/lib/api/errors";

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["platform-settings"],
    queryFn: getPlatformSettings,
    staleTime: 60_000,
  });
}

export function usePublicSettings() {
  const query = useQuery({
    queryKey: ["public-settings"],
    queryFn: getPublicSettings,
    staleTime: 300_000,
    refetchOnWindowFocus: true,
    refetchInterval: (currentQuery) => {
      const nextUpdate = currentQuery.state.data?.data?.nextAdmissionsUpdateAt;
      if (!nextUpdate) return false;
      const delay = new Date(nextUpdate).getTime() - Date.now();
      return Number.isFinite(delay)
        ? Math.min(Math.max(delay + 100, 1_000), 86_400_000)
        : false;
    },
  });

  const mb = query.data?.data?.settings?.find(
    (setting) => setting.key === "security.max_upload_mb"
  )?.value?.mb;
  useEffect(() => {
    setFileSizeLimitMB(typeof mb === "number" ? mb : null);
  }, [mb]);

  return query;
}

export function useInstitutionProfile() {
  const { data } = usePublicSettings();
  const settings = data?.data?.settings ?? [];
  const readString = (key: string, field: string) => {
    const value = settings.find((setting) => setting.key === key)?.value[field];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };

  return {
    name: readString("institution.name", "name"),
    productName: readString("institution.product_name", "name"),
    logoUrl:
      data?.data?.settings?.find((setting) => setting.key === "institution.logo")?.url ??
      null,
    sessionLabel: readString("institution.session_label", "label"),
    contactEmail: readString("institution.contact_email", "email"),
    tagline: readString("institution.tagline", "text"),
  };
}

export type LandingAdmissionDate = {
  icon?: string;
  label: string;
  value: string;
};

export type LandingAdmissionStep = {
  title: string;
  description: string;
};

export type LandingAdmissionsContent = {
  eyebrow: string;
  title: string;
  description: string;
  emptyText: string;
  dates: LandingAdmissionDate[];
  steps: LandingAdmissionStep[];
  primaryLabel: string;
  secondaryLabel: string;
};

function readSettingString(
  value: Record<string, unknown>,
  key: string,
  fallback: string
) {
  const field = value[key];
  return typeof field === "string" && field.trim() ? field.trim() : fallback;
}

function parseAdmissionDates(input: unknown): LandingAdmissionDate[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item): LandingAdmissionDate | null => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const label = typeof record.label === "string" ? record.label.trim() : "";
      const date = typeof record.value === "string" ? record.value.trim() : "";
      if (!label || !date) return null;
      return {
        icon: typeof record.icon === "string" ? record.icon : undefined,
        label,
        value: date,
      };
    })
    .filter((item): item is LandingAdmissionDate => item !== null);
}

function parseAdmissionSteps(input: unknown): LandingAdmissionStep[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const title = typeof record.title === "string" ? record.title.trim() : "";
      const description =
        typeof record.description === "string" ? record.description.trim() : "";
      if (!title || !description) return null;
      return { title, description };
    })
    .filter((item): item is LandingAdmissionStep => item !== null);
}

export function useLandingAdmissions(): LandingAdmissionsContent {
  const { data } = usePublicSettings();
  const value =
    data?.data?.settings?.find((setting) => setting.key === "website.admissions")
      ?.value ?? {};

  // The public API normally sends fully generated landing-page copy. Derive it
  // here too when only the canonical admin date is present, so the page never
  // falls back to "coming soon" while a saved date is available.
  const applicationOpensAt =
    typeof value.applicationOpensAt === "string"
      ? value.applicationOpensAt.trim()
      : "";
  if (applicationOpensAt) {
    const [year, month, day] = applicationOpensAt.split("-").map(Number);
    const openingDate = new Date(year, month - 1, day);
    if (
      Number.isFinite(openingDate.getTime()) &&
      openingDate.getFullYear() === year &&
      openingDate.getMonth() === month - 1 &&
      openingDate.getDate() === day
    ) {
      const formattedDate = new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(openingDate);
      const currentDate = new Date();
      const today = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        currentDate.getDate()
      );
      const isOpen = openingDate <= today;

      return {
        eyebrow: "Admissions",
        title: isOpen
          ? "Applications are now open"
          : "Applications open soon",
        description: isOpen
          ? "We are accepting applications. Contact admissions for help with programmes and entry requirements."
          : "Applications for the next intake are scheduled to open on the date below.",
        emptyText: isOpen
          ? "Applications are now open. Contact admissions for application information."
          : "Applications have not opened yet.",
        dates: [
          {
            icon: "calendar",
            label: isOpen ? "Application status" : "Opening date",
            value: isOpen ? `Open now · since ${formattedDate}` : formattedDate,
          },
        ],
        steps: [
          {
            title: isOpen ? "Start your application" : "Prepare for applications",
            description: isOpen
              ? "Contact admissions for the application form, programme choices, and entry requirements."
              : "Review available programmes and prepare your supporting documents before applications open.",
          },
        ],
        primaryLabel: "Contact admissions",
        secondaryLabel: "Read FAQs",
      };
    }
  }

  return {
    eyebrow: readSettingString(value, "eyebrow", "Admissions"),
    title: readSettingString(value, "title", "Your next chapter starts here"),
    description: readSettingString(
      value,
      "description",
      "A clear pathway from application to orientation, with dates and requirements published in advance."
    ),
    emptyText: readSettingString(
      value,
      "emptyText",
      "Admissions dates and steps will be published soon."
    ),
    dates: parseAdmissionDates(value.dates),
    steps: parseAdmissionSteps(value.steps),
    primaryLabel: readSettingString(value, "primaryLabel", "Contact admissions"),
    secondaryLabel: readSettingString(value, "secondaryLabel", "Read FAQs"),
  };
}

export function useUpdatePlatformSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updatePlatformSettings,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["platform-settings"] });
      void qc.invalidateQueries({ queryKey: ["public-settings"] });
    },
    onError: (error) => toast.error(normalizeError(error).message),
  });
}
