import type { FacilityWithDetails } from "@/lib/facilities";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { getOverallStatus } from "@/lib/utils";

export type CompareInsight = {
  id: string;
  label: string;
  facilityId: string;
  facilityName: string;
  value: string;
};

export function getOpenServiceCount(facility: FacilityWithDetails) {
  return facility.services.filter((s) => s.status === "OPEN").length;
}

export function getLabAvailableCount(facility: FacilityWithDetails) {
  return facility.labItems.filter((l) => l.available).length;
}

export function getOnDutyCount(facility: FacilityWithDetails) {
  return facility.physicians.filter((p) => p.isOnDuty).length;
}

export function computeCompareInsights(
  facilities: FacilityWithDetails[]
): CompareInsight[] {
  if (facilities.length < 2) return [];

  const insights: CompareInsight[] = [];

  const withWait = facilities.filter((f) => f.queue?.estimatedWait != null);
  if (withWait.length >= 2) {
    const best = withWait.reduce((a, b) =>
      (a.queue!.estimatedWait <= b.queue!.estimatedWait ? a : b)
    );
    insights.push({
      id: "wait",
      label: "Shortest wait",
      facilityId: best.id,
      facilityName: best.name,
      value: `~${best.queue!.estimatedWait} min`,
    });
  }

  const openCounts = facilities.map((f) => ({
    f,
    count: getOpenServiceCount(f),
  }));
  const bestOpen = openCounts.reduce((a, b) => (a.count >= b.count ? a : b));
  if (bestOpen.count > 0) {
    insights.push({
      id: "services",
      label: "Most open services",
      facilityId: bestOpen.f.id,
      facilityName: bestOpen.f.name,
      value: `${bestOpen.count} open`,
    });
  }

  const withQueue = facilities.filter((f) => f.queue != null);
  if (withQueue.length >= 2) {
    const shortest = withQueue.reduce((a, b) =>
      a.queue!.queueCount <= b.queue!.queueCount ? a : b
    );
    insights.push({
      id: "queue",
      label: "Smallest queue",
      facilityId: shortest.id,
      facilityName: shortest.name,
      value: `${shortest.queue!.queueCount} waiting`,
    });
  }

  const labCounts = facilities.map((f) => ({
    f,
    count: getLabAvailableCount(f),
  }));
  const bestLab = labCounts.reduce((a, b) => (a.count >= b.count ? a : b));
  if (bestLab.count > 0) {
    insights.push({
      id: "labs",
      label: "Most lab tests",
      facilityId: bestLab.f.id,
      facilityName: bestLab.f.name,
      value: `${bestLab.count} available`,
    });
  }

  return insights;
}

export function isBestForMetric(
  facilityId: string,
  metric: "wait" | "open" | "queue" | "labs",
  facilities: FacilityWithDetails[]
) {
  if (facilities.length < 2) return false;

  if (metric === "wait") {
    const waits = facilities
      .map((f) => ({ id: f.id, wait: f.queue?.estimatedWait }))
      .filter((x): x is { id: string; wait: number } => x.wait != null);
    if (waits.length === 0) return false;
    const min = Math.min(...waits.map((w) => w.wait));
    return waits.find((w) => w.wait === min)?.id === facilityId;
  }

  if (metric === "open") {
    const counts = facilities.map((f) => ({ id: f.id, n: getOpenServiceCount(f) }));
    const max = Math.max(...counts.map((c) => c.n));
    return counts.find((c) => c.n === max)?.id === facilityId;
  }

  if (metric === "queue") {
    const counts = facilities
      .map((f) => ({ id: f.id, n: f.queue?.queueCount }))
      .filter((x): x is { id: string; n: number } => x.n != null);
    if (counts.length === 0) return false;
    const min = Math.min(...counts.map((c) => c.n));
    return counts.find((c) => c.n === min)?.id === facilityId;
  }

  if (metric === "labs") {
    const counts = facilities.map((f) => ({ id: f.id, n: getLabAvailableCount(f) }));
    const max = Math.max(...counts.map((c) => c.n));
    return counts.find((c) => c.n === max)?.id === facilityId;
  }

  return false;
}

export function getMaxWait(facilities: FacilityWithDetails[]) {
  return Math.max(
    ...facilities.map((f) => f.queue?.estimatedWait ?? 0),
    1
  );
}

export { SERVICE_CATEGORIES, getOverallStatus };
