"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Calendar,
  GitCompare,
  Plus,
  Search,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { FACILITY_TYPE_LABELS } from "@/lib/constants";
import type { FacilityWithDetails } from "@/lib/facilities";
import {
  computeCompareInsights,
  getLabAvailableCount,
  getMaxWait,
  getOnDutyCount,
  getOpenServiceCount,
  getOverallStatus,
  isBestForMetric,
  SERVICE_CATEGORIES,
} from "@/lib/compare";
import {
  MAX_COMPARE,
  readCompareIds,
  writeCompareIds,
} from "@/lib/compare-storage";
import { formatLastUpdated, cn } from "@/lib/utils";

export default function CompareContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [allFacilities, setAllFacilities] = useState<FacilityWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addQuery, setAddQuery] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    fetch("/api/facilities")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setAllFacilities(data);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const fromUrl = searchParams.get("ids")?.split(",").filter(Boolean) ?? [];
    const ids =
      fromUrl.length > 0 ? fromUrl.slice(0, MAX_COMPARE) : readCompareIds();
    setSelectedIds(ids);
    setInitialized(true);
  }, [searchParams]);

  const syncSelection = useCallback(
    (ids: string[]) => {
      const next = ids.slice(0, MAX_COMPARE);
      setSelectedIds(next);
      writeCompareIds(next);
      const query = next.length ? `?ids=${next.join(",")}` : "";
      router.replace(`/compare${query}`, { scroll: false });
    },
    [router]
  );

  const facilities = useMemo(
    () =>
      selectedIds
        .map((id) => allFacilities.find((f) => f.id === id))
        .filter((f): f is FacilityWithDetails => f != null),
    [selectedIds, allFacilities]
  );

  const insights = useMemo(() => computeCompareInsights(facilities), [facilities]);
  const maxWait = useMemo(() => getMaxWait(facilities), [facilities]);

  const addCandidates = useMemo(() => {
    const q = addQuery.trim().toLowerCase();
    return allFacilities
      .filter((f) => !selectedIds.includes(f.id))
      .filter(
        (f) =>
          !q ||
          f.name.toLowerCase().includes(q) ||
          f.district.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allFacilities, selectedIds, addQuery]);

  const addFacility = (id: string) => {
    if (selectedIds.includes(id) || selectedIds.length >= MAX_COMPARE) return;
    syncSelection([...selectedIds, id]);
    setAddQuery("");
  };

  const removeFacility = (id: string) => {
    syncSelection(selectedIds.filter((x) => x !== id));
  };

  if (!initialized || loading) {
    return (
      <div className="compare-loading grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="auth-shimmer h-48 rounded-2xl border border-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="compare-hero rounded-2xl p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-100">
              <GitCompare className="h-4 w-4" />
              Side-by-side
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Compare facilities</h1>
            <p className="mt-2 max-w-xl text-sm text-blue-100">
              Live wait times, services, labs, and queue data — pick up to {MAX_COMPARE}{" "}
              clinics or hospitals and see who wins at a glance.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur-sm hover:bg-white/25"
          >
            Find more care
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {insights.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {insights.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setHighlightId(item.facilityId)}
                className={cn(
                  "compare-insight-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-left text-xs font-semibold transition",
                  highlightId === item.facilityId && "ring-2 ring-white/50"
                )}
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {item.label}:{" "}
                  <span className="text-white">{item.facilityName.split(" ")[0]}…</span>{" "}
                  ({item.value})
                </span>
              </button>
            ))}
          </div>
        )}
      </header>

      <section className="compare-picker rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900">
            Your comparison ({facilities.length}/{MAX_COMPARE})
          </p>
          {facilities.length < MAX_COMPARE && (
            <span className="text-xs text-slate-500">Add another facility below</span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {facilities.map((f) => (
            <span
              key={f.id}
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 py-1 pl-3 pr-1 text-sm font-medium text-blue-900"
            >
              {f.name.length > 28 ? `${f.name.slice(0, 28)}…` : f.name}
              <button
                type="button"
                onClick={() => removeFacility(f.id)}
                className="rounded-full p-1 hover:bg-blue-100"
                aria-label={`Remove ${f.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          {facilities.length === 0 && (
            <span className="text-sm text-slate-500">No facilities selected yet</span>
          )}
        </div>

        {facilities.length < MAX_COMPARE && (
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={addQuery}
              onChange={(e) => setAddQuery(e.target.value)}
              placeholder="Search to add a facility…"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {addCandidates.length > 0 && addQuery.trim() && (
              <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                {addCandidates.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => addFacility(f.id)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-blue-50"
                    >
                      <span>
                        <span className="font-medium text-slate-900">{f.name}</span>
                        <span className="ml-2 text-slate-500">{f.district}</span>
                      </span>
                      <Plus className="h-4 w-4 shrink-0 text-blue-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {facilities.length === 0 ? (
        <div className="compare-empty rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <GitCompare className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-lg font-semibold text-slate-800">Nothing to compare yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Search above to add facilities, or go to the home page and tap Compare on any listing.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse facilities
          </Link>
        </div>
      ) : (
        <>
          <div
            className={cn(
              "grid gap-4",
              facilities.length === 1 && "sm:grid-cols-1",
              facilities.length === 2 && "sm:grid-cols-2",
              facilities.length === 3 && "lg:grid-cols-3"
            )}
          >
            {facilities.map((f) => {
              const overall = getOverallStatus(f.services, f.queue);
              const wait = f.queue?.estimatedWait;
              const waitPct = wait != null ? Math.round((wait / maxWait) * 100) : 0;
              const highlighted = highlightId === f.id;

              return (
                <article
                  key={f.id}
                  onMouseEnter={() => setHighlightId(f.id)}
                  onMouseLeave={() => setHighlightId(null)}
                  className={cn(
                    "compare-facility-card rounded-2xl border bg-white p-5 transition",
                    highlighted
                      ? "border-blue-400 shadow-lg shadow-blue-500/10 ring-2 ring-blue-100"
                      : "border-slate-200"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <StatusBadge status={overall} />
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {FACILITY_TYPE_LABELS[f.type]} · {f.district}
                      </p>
                      <h2 className="mt-1 text-lg font-bold leading-snug text-slate-900">
                        <Link href={`/facilities/${f.slug}`} className="hover:text-blue-700">
                          {f.name}
                        </Link>
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFacility(f.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">Est. wait</span>
                        {isBestForMetric(f.id, "wait", facilities) && (
                          <span className="flex items-center gap-0.5 font-bold text-emerald-600">
                            <Sparkles className="h-3 w-3" /> Best
                          </span>
                        )}
                      </div>
                      <p className="text-2xl font-bold tabular-nums text-slate-900">
                        {wait != null ? `~${wait} min` : "—"}
                      </p>
                      {wait != null && (
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              isBestForMetric(f.id, "wait", facilities)
                                ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                                : "bg-gradient-to-r from-blue-600 to-blue-400"
                            )}
                            style={{ width: `${waitPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-lg font-bold text-slate-900">
                          {f.queue?.queueCount ?? "—"}
                        </p>
                        <p className="text-[10px] font-medium uppercase text-slate-500">In queue</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-lg font-bold text-slate-900">
                          {getOpenServiceCount(f)}
                        </p>
                        <p className="text-[10px] font-medium uppercase text-slate-500">Open svcs</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-lg font-bold text-slate-900">{getOnDutyCount(f)}</p>
                        <p className="text-[10px] font-medium uppercase text-slate-500">On duty</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-2 py-2">
                        <p className="text-lg font-bold text-slate-900">
                          {getLabAvailableCount(f)}
                        </p>
                        <p className="text-[10px] font-medium uppercase text-slate-500">Lab tests</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/facilities/${f.slug}#book`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Book
                    </Link>
                    <Link
                      href={`/facilities/${f.slug}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-200"
                    >
                      Details
                    </Link>
                  </div>

                  <p className="mt-3 text-[11px] text-slate-400">
                    Updated {formatLastUpdated(f.lastDataUpdateAt)}
                  </p>
                </article>
              );
            })}
          </div>

          <section className="compare-matrix overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Activity className="h-4 w-4 text-blue-600" />
                Service availability matrix
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="p-3 text-left font-semibold text-slate-500">Service</th>
                    {facilities.map((f) => (
                      <th
                        key={f.id}
                        className={cn(
                          "p-3 text-left font-semibold transition",
                          highlightId === f.id ? "bg-blue-50 text-blue-900" : "text-slate-900"
                        )}
                      >
                        {f.name.split(" ")[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SERVICE_CATEGORIES.map((cat) => (
                    <tr key={cat.value} className="border-b border-slate-50">
                      <td className="p-3 font-medium text-slate-700">{cat.label}</td>
                      {facilities.map((f) => {
                        const svc = f.services.find((s) => s.category === cat.value);
                        return (
                          <td
                            key={f.id}
                            className={cn(
                              "p-3 transition",
                              highlightId === f.id && "bg-blue-50/60"
                            )}
                          >
                            {svc ? (
                              <StatusBadge status={svc.status} />
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
