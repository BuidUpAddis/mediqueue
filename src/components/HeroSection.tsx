"use client";

import Link from "next/link";
import { Search, MapPin, GitCompare } from "lucide-react";
import { BRAND } from "@/lib/brand";
import type { FacilityWithDetails } from "@/lib/facilities";
import { getOverallStatus } from "@/lib/utils";

type HeroSectionProps = {
  query: string;
  onQueryChange: (value: string) => void;
  facilities: FacilityWithDetails[];
  loading: boolean;
};

function useLiveStats(facilities: FacilityWithDetails[], loading: boolean) {
  if (loading || facilities.length === 0) {
    return {
      total: 0,
      openCount: 0,
      avgWait: null as number | null,
      inQueue: 0,
    };
  }

  const openCount = facilities.filter(
    (f) => getOverallStatus(f.services, f.queue) === "OPEN"
  ).length;

  const waits = facilities
    .map((f) => f.queue?.estimatedWait)
    .filter((w): w is number => w != null);

  const avgWait =
    waits.length > 0
      ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length)
      : null;

  const inQueue = facilities.reduce(
    (sum, f) => sum + (f.queue?.queueCount ?? 0),
    0
  );

  return { total: facilities.length, openCount, avgWait, inQueue };
}

export function HeroSection({
  query,
  onQueryChange,
  facilities,
  loading,
}: HeroSectionProps) {
  const stats = useLiveStats(facilities, loading);

  return (
    <header className="facility-hero overflow-hidden rounded-3xl text-white">
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-sky-300" />
                </span>
                Live
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                {BRAND.region}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-100">
                No login
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
              Find care before you travel
            </h1>
            <p className="mt-2 flex items-start gap-2 text-sm text-blue-100">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              {BRAND.tagline} — search hospitals, clinics, and labs across Kigali.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {BRAND.values.map((value) => (
                <span
                  key={value}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-blue-50"
                >
                  {value}
                </span>
              ))}
            </div>

            <div className="relative mt-6">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search hospital, clinic, district, or lab…"
                className="w-full rounded-xl border-0 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 shadow-lg shadow-blue-950/10 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
          </div>

          <Link
            href="/compare"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur-sm hover:bg-white/25"
          >
            <GitCompare className="h-4 w-4" /> Compare
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="facility-stat-tile rounded-xl px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">
              Avg wait
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {loading ? "…" : stats.avgWait != null ? `~${stats.avgWait}` : "—"}
              {stats.avgWait != null && (
                <span className="text-sm font-semibold text-blue-100"> min</span>
              )}
            </p>
          </div>
          <div className="facility-stat-tile rounded-xl px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">
              Open now
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {loading ? "…" : stats.openCount}
            </p>
          </div>
          <div className="facility-stat-tile rounded-xl px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">
              Listed
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {loading ? "…" : stats.total}
            </p>
          </div>
          <div className="facility-stat-tile rounded-xl px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">
              In queue
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {loading ? "…" : stats.inQueue}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-blue-200/80">
          Live data · {loading ? "Updating…" : "Across all listed facilities"}
        </p>
      </div>
    </header>
  );
}
