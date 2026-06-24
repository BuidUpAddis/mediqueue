"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Pause,
  AlertTriangle,
  RefreshCw,
  CalendarClock,
  FlaskConical,
  Stethoscope,
  Layers,
  Users,
  Timer,
  Loader2,
} from "lucide-react";
import type { FacilityWithDetails } from "@/lib/facilities";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { PortalShell } from "@/components/PortalShell";
import { formatLastUpdated, getOverallStatus, cn, isDataStale } from "@/lib/utils";
import { format } from "date-fns";
import type { BookingStatus, ServiceCategory, ServiceStatus } from "@/generated/prisma/enums";

type StaffBooking = {
  id: string;
  reference: string;
  patientName: string;
  patientPhone: string;
  scheduledAt: string;
  status: BookingStatus;
  category: ServiceCategory;
  physician: { name: string; specialty: string } | null;
};

type StaffDashboardData = FacilityWithDetails & { bookings: StaffBooking[] };

const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  OPEN: "Open",
  LIMITED: "Limited",
  CLOSED: "Closed",
};

const BOOKING_STATUS_STYLE: Record<BookingStatus, string> = {
  CONFIRMED: "bg-blue-50 text-blue-800 ring-blue-100",
  PENDING: "bg-amber-50 text-amber-800 ring-amber-100",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-emerald-50 text-emerald-800 ring-emerald-100",
  NO_SHOW: "bg-red-50 text-red-800 ring-red-100",
};

function StaffSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="h-40 rounded-3xl bg-blue-200/40" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 rounded-2xl bg-slate-200/60" />
        ))}
      </div>
    </div>
  );
}

export function StaffDashboard() {
  const router = useRouter();
  const [facility, setFacility] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const applyFacility = useCallback((data: Record<string, unknown>) => {
    if (!data?.id || !Array.isArray(data.services)) {
      setActionError("Could not load facility data. Try refreshing.");
      return false;
    }
    setFacility({
      ...(data as StaffDashboardData),
      bookings: (data.bookings as StaffBooking[] | undefined) ?? [],
    });
    setActionError(null);
    return true;
  }, []);

  const load = useCallback(async () => {
    setActionError(null);
    const res = await fetch("/api/staff/dashboard", { credentials: "same-origin" });
    if (res.status === 401) {
      router.push("/staff/login");
      return;
    }
    const data = await res.json();
    if (!res.ok) {
      setActionError(data.error ?? "Failed to load dashboard");
      setLoading(false);
      return;
    }
    applyFacility(data);
    setLoading(false);
  }, [applyFacility, router]);

  useEffect(() => {
    load();
  }, [load]);

  const patch = useCallback(
    async (body: object) => {
      setSaving(true);
      setActionError(null);
      try {
        const res = await fetch("/api/staff/dashboard", {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
          router.push("/staff/login");
          return;
        }

        if (!res.ok) {
          setActionError(
            typeof data.error === "string"
              ? data.error
              : "Update failed. Please try again."
          );
          return;
        }

        applyFacility(data);
      } catch {
        setActionError("Network error. Check your connection and try again.");
      } finally {
        setSaving(false);
      }
    },
    [applyFacility, router]
  );

  const logout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/staff/login");
  };

  if (loading) {
    return (
      <PortalShell
        title="Staff dashboard"
        subtitle="Loading facility data…"
        variant="staff"
        onLogout={logout}
      >
        <StaffSkeleton />
      </PortalShell>
    );
  }

  if (!facility) {
    return (
      <PortalShell
        title="Staff dashboard"
        subtitle="Unable to load"
        variant="staff"
        onLogout={logout}
      >
        <p className="text-center text-sm text-red-600">
          {actionError ?? "Something went wrong."}
        </p>
        <button
          type="button"
          onClick={load}
          className="mx-auto mt-4 block rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
        >
          Retry
        </button>
      </PortalShell>
    );
  }

  const stale = isDataStale(facility.lastDataUpdateAt, 4);
  const pausedUntil = facility.updatesPausedUntil
    ? new Date(facility.updatesPausedUntil)
    : null;
  const isPaused = pausedUntil != null && pausedUntil > new Date();
  const controlsDisabled = saving || isPaused;
  const overall = getOverallStatus(facility.services, facility.queue);
  const onDutyCount = facility.physicians.filter((d) => d.isOnDuty).length;
  const openServices = facility.services.filter((s) => s.status === "OPEN").length;
  const pendingBookings = facility.bookings.filter((b) => b.status === "PENDING").length;

  return (
    <PortalShell
      title={facility.name}
      subtitle="Quick update · under 60 seconds"
      variant="staff"
      onLogout={logout}
      actions={
        saving ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving
          </span>
        ) : (
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        )
      }
    >
      <div className="mx-auto max-w-6xl space-y-5 pb-24 lg:pb-8">
        {actionError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {actionError}
          </div>
        )}

        {isPaused && (
          <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-blue-900">Updates paused</p>
              <p className="mt-0.5 text-sm text-blue-800">
                Resume to change queue, services, and lab status
                {pausedUntil &&
                  ` · until ${pausedUntil.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => patch({ action: "resume" })}
              disabled={saving}
              className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Resume updates
            </button>
          </div>
        )}

        <header className="staff-hero overflow-hidden rounded-3xl text-white">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-60" />
                      <span className="relative h-2 w-2 rounded-full bg-sky-300" />
                    </span>
                    Live desk
                  </span>
                  <StatusBadge
                    status={overall}
                    className="!bg-white/15 !text-white [&_span]:!bg-sky-300"
                  />
                </div>
                <p className="mt-3 text-sm text-blue-100">
                  Updated {formatLastUpdated(facility.lastDataUpdateAt)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: "In queue", value: facility.queue?.queueCount ?? 0 },
                  { label: "Est. wait", value: `~${facility.queue?.estimatedWait ?? 0}m` },
                  { label: "On duty", value: onDutyCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="facility-stat-tile min-w-[4.5rem] rounded-xl px-2 py-2.5 text-center sm:min-w-[5.5rem] sm:px-3 sm:py-3"
                  >
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-blue-200 sm:text-[10px]">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums sm:text-xl">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </header>

        {stale && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Data getting stale</p>
              <p className="mt-0.5 text-amber-800/90">
                Not updated in 4+ hours. Tap a service or queue control to refresh what
                patients see.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Queue — primary control */}
          <section className="medical-card rounded-2xl p-5 lg:col-span-5">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-slate-900">Queue</h2>
            </div>
            <div className="flex items-center justify-center gap-4 sm:gap-8">
              <button
                type="button"
                disabled={controlsDisabled}
                onClick={() => patch({ action: "queue_delta", delta: -1 })}
                aria-label="Decrease queue"
                className="staff-queue-btn flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 sm:h-16 sm:w-16"
              >
                <Minus className="h-7 w-7" />
              </button>
              <div className="text-center">
                <p className="text-5xl font-bold tabular-nums text-slate-900 sm:text-6xl">
                  {facility.queue?.queueCount ?? 0}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">
                  <Timer className="h-4 w-4" />~{facility.queue?.estimatedWait ?? 0} min wait
                </p>
              </div>
              <button
                type="button"
                disabled={controlsDisabled}
                onClick={() => patch({ action: "queue_delta", delta: 1 })}
                aria-label="Increase queue"
                className="staff-queue-btn flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 sm:h-16 sm:w-16"
              >
                <Plus className="h-7 w-7" />
              </button>
            </div>
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={() => patch({ action: "pause", minutes: 15 })}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Pause className="h-4 w-4" />
              Pause updates 15 min
            </button>
          </section>

          {/* Services */}
          <section className="medical-card rounded-2xl p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600" />
                <h2 className="font-semibold text-slate-900">Services</h2>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                {openServices} open
              </span>
            </div>
            <div className="space-y-2">
              {facility.services.map((svc) => {
                const label =
                  SERVICE_CATEGORIES.find((c) => c.value === svc.category)?.label ??
                  svc.category;
                return (
                  <div
                    key={svc.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm font-medium text-slate-800">{label}</span>
                    <div className="flex flex-wrap gap-1">
                      {(["OPEN", "LIMITED", "CLOSED"] as ServiceStatus[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={controlsDisabled}
                          onClick={() =>
                            patch({
                              action: "service",
                              category: svc.category as ServiceCategory,
                              status: s,
                            })
                          }
                          className={cn(
                            "min-w-[4.5rem] flex-1 rounded-lg px-2 py-2 text-xs font-semibold transition sm:flex-none sm:px-3",
                            svc.status === s
                              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                          )}
                        >
                          <span className="sm:hidden">{s[0]}</span>
                          <span className="hidden sm:inline">{SERVICE_STATUS_LABELS[s]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Bookings */}
          {facility.bookings.length > 0 && (
            <section className="medical-card rounded-2xl p-5 md:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-5 w-5 text-blue-600" />
                  <h2 className="font-semibold text-slate-900">Upcoming bookings</h2>
                </div>
                {pendingBookings > 0 && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    {pendingBookings} pending
                  </span>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {facility.bookings.map((b) => (
                  <article
                    key={b.id}
                    className="rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/80 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{b.patientName}</p>
                        <p className="text-xs text-slate-500">{b.patientPhone}</p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1",
                          BOOKING_STATUS_STYLE[b.status]
                        )}
                      >
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      {format(new Date(b.scheduledAt), "EEE d MMM · h:mm a")}
                    </p>
                    {b.physician && (
                      <p className="mt-1 text-xs text-slate-500">{b.physician.name}</p>
                    )}
                    <p className="mt-2 font-mono text-[11px] text-blue-700">{b.reference}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {b.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={controlsDisabled}
                            onClick={() =>
                              patch({
                                action: "booking_status",
                                bookingId: b.id,
                                status: "CONFIRMED",
                              })
                            }
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            disabled={controlsDisabled}
                            onClick={() =>
                              patch({
                                action: "booking_status",
                                bookingId: b.id,
                                status: "CANCELLED",
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {b.status === "CONFIRMED" && (
                        <button
                          type="button"
                          disabled={controlsDisabled}
                          onClick={() =>
                            patch({
                              action: "booking_status",
                              bookingId: b.id,
                              status: "COMPLETED",
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                        >
                          Mark completed
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Physicians */}
          {facility.physicians.length > 0 && (
            <section className="medical-card rounded-2xl p-5">
              <div className="mb-4 flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-blue-600" />
                <h2 className="font-semibold text-slate-900">Physicians</h2>
              </div>
              <div className="space-y-2">
                {facility.physicians.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    disabled={controlsDisabled}
                    onClick={() =>
                      patch({
                        action: "physician",
                        physicianId: doc.id,
                        isOnDuty: !doc.isOnDuty,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{doc.name}</p>
                      <p className="truncate text-xs text-slate-500">{doc.specialty}</p>
                    </div>
                    <StatusBadge
                      status={doc.isOnDuty ? "OPEN" : "CLOSED"}
                      label={doc.isOnDuty ? "On duty" : "Off duty"}
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Lab tests */}
          <section
            className={cn(
              "medical-card rounded-2xl p-5",
              facility.physicians.length === 0 && "md:col-span-2"
            )}
          >
            <div className="mb-4 flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-slate-900">Lab tests</h2>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {facility.labItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={controlsDisabled}
                  onClick={() =>
                    patch({
                      action: "lab",
                      testName: item.testName,
                      available: !item.available,
                    })
                  }
                  className={cn(
                    "rounded-xl px-2 py-2.5 text-xs font-medium transition sm:py-3 sm:text-sm",
                    item.available
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/15 hover:bg-blue-700"
                      : "bg-slate-100 text-slate-500 ring-1 ring-slate-200 hover:bg-slate-200"
                  )}
                >
                  {item.testName}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Mobile sticky actions */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur-sm lg:hidden">
          <div className="mx-auto flex max-w-6xl gap-2">
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={() => patch({ action: "pause", minutes: 15 })}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-medium disabled:opacity-50"
            >
              <Pause className="h-4 w-4" /> Pause
            </button>
            <button
              type="button"
              onClick={load}
              disabled={saving}
              className="flex items-center justify-center rounded-xl bg-blue-600 px-5 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-5 w-5", saving && "animate-spin")} />
            </button>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
