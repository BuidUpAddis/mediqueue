import { clsx, type ClassValue } from "clsx";
import {
  ServiceStatus,
  UtilisationLevel,
} from "@/generated/prisma/enums";
import type {
  FacilityService,
  QueueStatus,
} from "@/generated/prisma/browser";
import { formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatLastUpdated(date: Date | string | null | undefined) {
  if (!date) return "No recent updates";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function getOverallStatus(
  services: Pick<FacilityService, "status">[],
  queue?: Pick<QueueStatus, "utilisation"> | null
): "OPEN" | "LIMITED" | "CLOSED" {
  if (services.length === 0) return "LIMITED";
  const allClosed = services.every((s) => s.status === ServiceStatus.CLOSED);
  if (allClosed) return "CLOSED";
  const anyOpen = services.some((s) => s.status === ServiceStatus.OPEN);
  if (anyOpen && queue?.utilisation !== UtilisationLevel.FULL) return "OPEN";
  return "LIMITED";
}

export function isDataStale(
  lastUpdate: Date | string | null | undefined,
  thresholdHours = 6
) {
  if (!lastUpdate) return true;
  const hours =
    (Date.now() - new Date(lastUpdate).getTime()) / (1000 * 60 * 60);
  return hours >= thresholdHours;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function sortByDistance<T extends { latitude: number | null; longitude: number | null }>(
  facilities: T[],
  userLat?: number,
  userLng?: number
): (T & { distanceKm?: number })[] {
  if (userLat == null || userLng == null) return facilities;
  return [...facilities]
    .map((f) => ({
      ...f,
      distanceKm:
        f.latitude != null && f.longitude != null
          ? haversineKm(userLat, userLng, f.latitude, f.longitude)
          : undefined,
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
}

export function calcEstimatedWait(queueCount: number, avgMinutes: number) {
  return Math.max(0, queueCount * avgMinutes);
}

export function utilisationFromQueue(
  queueCount: number,
  capacity = 30
): UtilisationLevel {
  const ratio = queueCount / capacity;
  if (ratio >= 1) return UtilisationLevel.FULL;
  if (ratio >= 0.7) return UtilisationLevel.HIGH;
  if (ratio >= 0.35) return UtilisationLevel.MODERATE;
  return UtilisationLevel.LOW;
}
