"use client";

import { Filter, MapPin } from "lucide-react";
import { KIGALI_DISTRICTS, SERVICE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type FilterBarProps = {
  district: string;
  category: string;
  openNow: boolean;
  lowWait: boolean;
  hasLocation: boolean;
  onDistrictChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onOpenNowChange: (value: boolean) => void;
  onLowWaitChange: (value: boolean) => void;
};

export function FilterBar({
  district,
  category,
  openNow,
  lowWait,
  hasLocation,
  onDistrictChange,
  onCategoryChange,
  onOpenNowChange,
  onLowWaitChange,
}: FilterBarProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 shrink-0 text-slate-400" />
        <select
          value={district}
          onChange={(e) => onDistrictChange(e.target.value)}
          className="filter-select min-w-0 flex-1 sm:flex-none"
          aria-label="District"
        >
          <option value="">All districts</option>
          {KIGALI_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="filter-select min-w-0 flex-1 sm:flex-none"
          aria-label="Service"
        >
          <option value="">All services</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <ToggleChip label="Open now" active={openNow} onClick={() => onOpenNowChange(!openNow)} />
        <ToggleChip label="Low wait" active={lowWait} onClick={() => onLowWaitChange(!lowWait)} />

        {hasLocation && (
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-blue-700">
            <MapPin className="h-3 w-3" /> Nearest first
          </span>
        )}
      </div>
    </section>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm font-medium transition",
        active
          ? "border-blue-600 bg-blue-600 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
      )}
    >
      {label}
    </button>
  );
}
