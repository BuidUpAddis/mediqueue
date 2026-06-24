"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { PortalShell } from "@/components/PortalShell";
import { isDataStale } from "@/lib/utils";

type SuperData = {
  facilities: Array<{
    id: string;
    name: string;
    district: string;
    type: string;
    plan: string;
    status: string;
    lastDataUpdateAt: string | null;
    profileComplete: boolean;
    firstUpdatePosted: boolean;
    staffAdded: boolean;
    _count: { searchEvents: number };
  }>;
  stats: {
    totalFacilities: number;
    activeFacilities: number;
    weeklyQueries: number;
    premiumFacilities: number;
    mrr: number;
    staleCount: number;
    dataFreshnessScore: number;
  };
  config: { staleDataThresholdHrs: number; premiumPriceRwf: number } | null;
};

export function SuperAdminPanel() {
  const router = useRouter();
  const [data, setData] = useState<SuperData | null>(null);

  const logout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/super/login");
  };

  const load = async () => {
    const res = await fetch("/api/super/dashboard");
    if (res.status === 401) router.push("/super/login");
    else setData(await res.json());
  };

  useEffect(() => {
    load();
  }, [router]);

  const updateStatus = async (facilityId: string, status: string) => {
    await fetch("/api/super/dashboard", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "facility_status", facilityId, status }),
    });
    load();
  };

  if (!data) {
    return (
      <PortalShell title="Super admin" subtitle="Loading…" variant="super" onLogout={logout}>
        <p className="text-center text-slate-500">Please wait</p>
      </PortalShell>
    );
  }

  const threshold = data.config?.staleDataThresholdHrs ?? 6;

  return (
    <PortalShell
      title="MediQueue Super Admin"
      subtitle="Platform-wide administration"
      variant="super"
      onLogout={logout}
    >
    <div className="mx-auto max-w-6xl space-y-8">

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Facilities", data.stats.totalFacilities],
          ["Active", data.stats.activeFacilities],
          ["Weekly queries", data.stats.weeklyQueries],
          ["MRR (RWF)", data.stats.mrr.toLocaleString()],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl border border-slate-200 p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 p-4">
        <p className="text-sm text-slate-500">Platform data freshness</p>
        <p className="text-3xl font-bold text-blue-700">
          {data.stats.dataFreshnessScore}%
        </p>
        <p className="text-sm text-slate-500">
          {data.stats.staleCount} facilities stale (&gt;{threshold}h)
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Facilities</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[800px] text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">District</th>
                <th className="px-4 py-2">Plan</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Onboarding</th>
                <th className="px-4 py-2">Queries</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.facilities.map((f) => (
                <tr key={f.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 font-medium">
                    {f.name}
                    {isDataStale(f.lastDataUpdateAt, threshold) && (
                      <span className="ml-2 text-xs text-amber-600">Stale</span>
                    )}
                  </td>
                  <td className="px-4 py-2">{f.district}</td>
                  <td className="px-4 py-2">{f.plan}</td>
                  <td className="px-4 py-2">
                    <StatusBadge
                      status={
                        f.status === "ACTIVE"
                          ? "OPEN"
                          : f.status === "BLOCKED"
                            ? "CLOSED"
                            : "LIMITED"
                      }
                      label={f.status}
                    />
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">
                    {[
                      f.profileComplete && "Profile",
                      f.firstUpdatePosted && "First update",
                      f.staffAdded && "Staff",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-2">{f._count.searchEvents}</td>
                  <td className="px-4 py-2">
                    {f.status !== "ACTIVE" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(f.id, "ACTIVE")}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        Activate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStatus(f.id, "BLOCKED")}
                        className="text-xs text-red-600"
                      >
                        Block
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
    </PortalShell>
  );
}
