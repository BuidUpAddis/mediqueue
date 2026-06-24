"use client";

import Link from "next/link";
import {
  Activity,
  Building2,
  FlaskConical,
  Heart,
  Stethoscope,
  Calendar,
  Scan,
  Droplets,
  ArrowUpRight,
} from "lucide-react";
import type { FacilityWithDetails } from "@/lib/facilities";
import { FACILITY_TYPE_LABELS, SERVICE_CATEGORIES } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { getOverallStatus, formatLastUpdated, cn } from "@/lib/utils";

const iconMap = {
  stethoscope: Stethoscope,
  flask: FlaskConical,
  scan: Scan,
  heart: Heart,
  droplet: Droplets,
  calendar: Calendar,
};

export function FacilityCard({
  facility,
  selected,
  onToggleCompare,
  distanceKm,
  featured,
}: {
  facility: FacilityWithDetails;
  featured?: boolean;
  selected?: boolean;
  onToggleCompare?: (id: string) => void;
  distanceKm?: number;
}) {
  const overall = getOverallStatus(facility.services, facility.queue);
  const openServices = facility.services
    .filter((s) => s.status === "OPEN")
    .map((s) => SERVICE_CATEGORIES.find((c) => c.value === s.category))
    .filter(Boolean);

  return (
    <article
      className={cn(
        "card-lift rounded-2xl p-5",
        featured
          ? "landing-featured-card border-2 border-blue-200 bg-gradient-to-br from-blue-50/90 to-white"
          : "medical-card"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={overall} />
            {featured && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Featured
              </span>
            )}
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {FACILITY_TYPE_LABELS[facility.type]}
            </span>
          </div>
          <h3 className="mt-2.5 text-lg font-semibold text-slate-900">
            <Link
              href={`/facilities/${facility.slug}`}
              className="inline-flex items-center gap-1 hover:text-blue-700"
            >
              {facility.name}
              <ArrowUpRight className="h-4 w-4 opacity-40" />
            </Link>
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {facility.district}
            {distanceKm != null && (
              <span className="font-medium text-mq-primary"> · {distanceKm.toFixed(1)} km</span>
            )}
          </p>
        </div>
        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(facility.id)}
            className={cn(
              "shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
              selected
                ? "bg-blue-600 text-white"
                : "border border-slate-200 text-slate-600 hover:border-slate-300"
            )}
          >
            {selected ? "Selected" : "Compare"}
          </button>
        )}
      </div>

      {facility.queue && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Est. wait
            </p>
            <p className="text-base font-semibold text-slate-900">
              ~{facility.queue.estimatedWait} min
              <span className="ml-1 text-sm font-normal text-slate-600">
                · {facility.queue.queueCount} waiting
              </span>
            </p>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {openServices.slice(0, 4).map((svc) => {
          const Icon = iconMap[svc!.icon as keyof typeof iconMap] ?? Building2;
          return (
            <span
              key={svc!.value}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800"
            >
              <Icon className="h-3 w-3" />
              {svc!.label}
            </span>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={`/facilities/${facility.slug}#book`}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          <Calendar className="h-3.5 w-3.5" />
          Book
        </Link>
      </div>

      <p className="mt-3 text-xs text-slate-400">
        Updated {formatLastUpdated(facility.lastDataUpdateAt)}
      </p>
    </article>
  );
}
