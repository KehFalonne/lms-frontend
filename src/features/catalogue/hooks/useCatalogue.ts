"use client";

import { useQuery } from "@tanstack/react-query";

import { getPublicCatalogue } from "../api/catalogue.api";

export function usePublicCatalogue() {
  return useQuery({
    queryKey: ["public-catalogue"],
    queryFn: getPublicCatalogue,
    staleTime: 300_000,
  });
}
