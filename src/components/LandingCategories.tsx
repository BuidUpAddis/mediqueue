"use client";

import {
  Stethoscope,
  FlaskConical,
  Scan,
  Heart,
  Droplets,
  Calendar,
} from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ServiceCategory } from "@/generated/prisma/enums";

const ICONS = {
  stethoscope: Stethoscope,
  flask: FlaskConical,
  scan: Scan,
  heart: Heart,
  droplet: Droplets,
  calendar: Calendar,
} as const;

export function LandingCategories({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (value: ServiceCategory | "") => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-600">
        Explore by need
      </p>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => onSelect("")}
          className={cn(
            "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition",
            !active
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          )}
        >
          All care
        </button>
        {SERVICE_CATEGORIES.map((cat) => {
          const Icon = ICONS[cat.icon as keyof typeof ICONS] ?? Stethoscope;
          const selected = active === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => onSelect(selected ? "" : cat.value)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition",
                selected
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              <Icon className="h-4 w-4" />
              {cat.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
