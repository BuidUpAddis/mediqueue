import type { FacilityWithDetails } from "@/lib/facilities";
import { getOverallStatus } from "@/lib/utils";

export function pickFeaturedFacilities(
  facilities: FacilityWithDetails[],
  limit = 3
): FacilityWithDetails[] {
  const candidates = [...facilities]
    .filter((f) => getOverallStatus(f.services, f.queue) !== "CLOSED")
    .sort(
      (a, b) =>
        (a.queue?.estimatedWait ?? 999) - (b.queue?.estimatedWait ?? 999)
    );

  const picked: FacilityWithDetails[] = [];
  const seenDistricts = new Set<string>();

  for (const facility of candidates) {
    if (picked.length >= limit) break;
    if (seenDistricts.has(facility.district) && picked.length >= 2) continue;
    picked.push(facility);
    seenDistricts.add(facility.district);
  }

  for (const facility of candidates) {
    if (picked.length >= limit) break;
    if (picked.some((p) => p.id === facility.id)) continue;
    picked.push(facility);
  }

  return picked;
}

export function hasActiveSearchFilters(filters: {
  query: string;
  district: string;
  category: string;
  openNow: boolean;
  lowWait: boolean;
}) {
  return Boolean(
    filters.query ||
      filters.district ||
      filters.category ||
      filters.openNow ||
      filters.lowWait
  );
}
