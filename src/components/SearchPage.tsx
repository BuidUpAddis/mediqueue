"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { FacilityCard } from "@/components/FacilityCard";
import { HeroSection } from "@/components/HeroSection";
import { FilterBar } from "@/components/FilterBar";
import { LandingFeatures } from "@/components/LandingFeatures";
import { LandingCategories } from "@/components/LandingCategories";
import { FeaturedFacilities } from "@/components/FeaturedFacilities";
import type { FacilityWithDetails } from "@/lib/facilities";
import { hasActiveSearchFilters, pickFeaturedFacilities } from "@/lib/landing";
import { writeCompareIds, readCompareIds } from "@/lib/compare-storage";
import { sortByDistance } from "@/lib/utils";
import Link from "next/link";
import type { ServiceCategory } from "@/generated/prisma/enums";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState<ServiceCategory | "">("");
  const [openNow, setOpenNow] = useState(false);
  const [lowWait, setLowWait] = useState(false);
  const [facilities, setFacilities] = useState<FacilityWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [compare, setCompare] = useState<string[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const filtersActive = hasActiveSearchFilters({
    query,
    district,
    category,
    openNow,
    lowWait,
  });

  const featured = useMemo(
    () => pickFeaturedFacilities(facilities, 3),
    [facilities]
  );

  const featuredIds = useMemo(() => new Set(featured.map((f) => f.id)), [featured]);

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (district) params.set("district", district);
    if (category) params.set("category", category);
    if (openNow) params.set("openNow", "true");
    if (lowWait) params.set("lowWait", "true");

    try {
      const res = await fetch(`/api/facilities?${params}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setFacilities(sortByDistance(data, coords?.lat, coords?.lng));
      }
    } catch {
      setFacilities([]);
    }
    setLoading(false);
  }, [query, district, category, openNow, lowWait, coords]);

  useEffect(() => {
    const t = setTimeout(fetchFacilities, 300);
    return () => clearTimeout(t);
  }, [fetchFacilities]);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {}
    );
  }, []);

  useEffect(() => {
    setCompare(readCompareIds());
  }, []);

  const toggleCompare = (id: string) => {
    setCompare((prev) => {
      let next: string[];
      if (prev.includes(id)) next = prev.filter((x) => x !== id);
      else if (prev.length >= 3) next = prev;
      else next = [...prev, id];
      writeCompareIds(next);
      return next;
    });
  };

  const showFeatured = !filtersActive && !loading && featured.length > 0;

  return (
    <div className="space-y-6">
      <HeroSection
        query={query}
        onQueryChange={setQuery}
        facilities={facilities}
        loading={loading}
      />

      <LandingFeatures />

      <LandingCategories
        active={category}
        onSelect={(value) => setCategory(value)}
      />

      {showFeatured && (
        <FeaturedFacilities
          facilities={featured}
          compare={compare}
          onToggleCompare={toggleCompare}
          coords={coords}
        />
      )}

      <FilterBar
        district={district}
        category={category}
        openNow={openNow}
        lowWait={lowWait}
        hasLocation={coords != null}
        onDistrictChange={setDistrict}
        onCategoryChange={(value) => setCategory(value as ServiceCategory | "")}
        onOpenNowChange={setOpenNow}
        onLowWaitChange={setLowWait}
      />

      {compare.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3">
          <span className="text-sm text-slate-700">
            {compare.length} selected to compare
          </span>
          <Link
            href={`/compare?ids=${compare.join(",")}`}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Compare →
          </Link>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          {filtersActive ? "Search results" : "All facilities"}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          {loading
            ? "Loading live data…"
            : `${facilities.length} facilit${facilities.length === 1 ? "y" : "ies"}${coords != null ? " · nearest first" : ""}`}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="auth-shimmer h-36 rounded-xl border border-slate-200" />
          ))}
        </div>
      ) : facilities.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <Activity className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 font-medium text-slate-800">No facilities found</p>
          <p className="mt-1 text-sm text-slate-500">Try fewer filters or another search term.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {facilities.map((f) => (
            <FacilityCard
              key={f.id}
              facility={f}
              featured={showFeatured && featuredIds.has(f.id)}
              selected={compare.includes(f.id)}
              onToggleCompare={toggleCompare}
              distanceKm={
                coords && f.latitude != null && f.longitude != null
                  ? sortByDistance([f], coords.lat, coords.lng)[0].distanceKm
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
