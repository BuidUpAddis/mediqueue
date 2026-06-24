"use client";

import Link from "next/link";
import { Star, ArrowRight } from "lucide-react";
import { FacilityCard } from "@/components/FacilityCard";
import type { FacilityWithDetails } from "@/lib/facilities";
import { sortByDistance } from "@/lib/utils";

export function FeaturedFacilities({
  facilities,
  compare,
  onToggleCompare,
  coords,
}: {
  facilities: FacilityWithDetails[];
  compare: string[];
  onToggleCompare: (id: string) => void;
  coords: { lat: number; lng: number } | null;
}) {
  if (facilities.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-600">
            <Star className="h-3.5 w-3.5 fill-blue-600 text-blue-600" />
            Featured facilities
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">
            Shortest waits right now
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Open facilities with the lowest estimated wait across Kigali.
          </p>
        </div>
        <Link
          href="/compare"
          className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800"
        >
          Compare picks
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
        {facilities.map((facility) => (
          <div
            key={facility.id}
            className="w-[min(100%,20rem)] shrink-0 snap-start sm:w-auto sm:shrink"
          >
            <FacilityCard
              facility={facility}
              featured
              selected={compare.includes(facility.id)}
              onToggleCompare={onToggleCompare}
              distanceKm={
                coords && facility.latitude != null && facility.longitude != null
                  ? sortByDistance([facility], coords.lat, coords.lng)[0].distanceKm
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
}
