"use client";

import Link from "next/link";
import {
  Phone,
  MapPin,
  Share2,
  Flag,
  MessageCircle,
  ExternalLink,
  Clock,
  Users,
  Calendar,
  ChevronLeft,
  Building2,
  Activity,
  Stethoscope,
  FlaskConical,
  Heart,
  Scan,
  Droplets,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FacilityWithDetails } from "@/lib/facilities";
import { StatusBadge } from "@/components/StatusBadge";
import { BookingPanel } from "@/components/BookingPanel";
import { FACILITY_TYPE_LABELS, SERVICE_CATEGORIES } from "@/lib/constants";
import { formatLastUpdated, getOverallStatus, cn } from "@/lib/utils";

const serviceIcons = {
  stethoscope: Stethoscope,
  flask: FlaskConical,
  scan: Scan,
  heart: Heart,
  droplet: Droplets,
  calendar: Calendar,
};

function physicianInitials(name: string) {
  return name
    .replace(/^Dr\.?\s*/i, "")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function FacilityDetail({ facility }: { facility: FacilityWithDetails }) {
  const [reported, setReported] = useState(false);
  const [activeSection, setActiveSection] = useState("services");
  const overall = getOverallStatus(facility.services, facility.queue);

  const openServices = facility.services.filter((s) => s.status === "OPEN").length;
  const onDutyCount = facility.physicians.filter((p) => p.isOnDuty).length;
  const labAvailable = facility.labItems.filter((l) => l.available).length;

  const specialties = useMemo(() => {
    try {
      return JSON.parse(facility.specialties) as string[];
    } catch {
      return [];
    }
  }, [facility.specialties]);

  const navItems = useMemo(
    () => [
      { id: "services", label: "Services" },
      ...(facility.physicians.length ? [{ id: "team", label: "Team" }] : []),
      ...(facility.labItems.length ? [{ id: "labs", label: "Labs" }] : []),
      { id: "hours", label: "Hours" },
      { id: "book", label: "Book" },
    ],
    [facility.physicians.length, facility.labItems.length]
  );

  useEffect(() => {
    const es = new EventSource(`/api/realtime?facilityId=${facility.id}`);
    es.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "update") window.location.reload();
    };
    return () => es.close();
  }, [facility.id]);

  useEffect(() => {
    const ids = navItems.map((n) => n.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.25, 0.5] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [navItems]);

  const scrollTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: facility.name, url });
    } else {
      await navigator.clipboard.writeText(url);
      alert("Link copied to clipboard");
    }
  };

  const reportIssue = async () => {
    await fetch("/api/data-issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        facilityId: facility.id,
        description: "Patient reported possibly stale data",
      }),
    });
    setReported(true);
  };

  return (
    <div className="pb-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-blue-700"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to search
      </Link>

      <header className="facility-hero mb-8 overflow-hidden rounded-3xl text-white">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={overall} className="!bg-white/15 !text-white [&_span]:!bg-sky-300" />
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                  {FACILITY_TYPE_LABELS[facility.type]}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-100">
                  {facility.district}
                </span>
              </div>
              <h1 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">{facility.name}</h1>
              <p className="mt-2 flex items-start gap-2 text-sm text-blue-100">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                {facility.address}
              </p>
              {specialties.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {specialties.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-blue-50"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={share}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur-sm hover:bg-white/25"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
              <button
                type="button"
                onClick={reportIssue}
                disabled={reported}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-white/20 disabled:opacity-50"
              >
                <Flag className="h-4 w-4" />
                {reported ? "Reported" : "Report"}
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facility.queue && (
              <div className="facility-stat-tile rounded-xl px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">Est. wait</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  ~{facility.queue.estimatedWait}
                  <span className="text-sm font-semibold text-blue-100"> min</span>
                </p>
              </div>
            )}
            <div className="facility-stat-tile rounded-xl px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">In queue</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{facility.queue?.queueCount ?? 0}</p>
            </div>
            <div className="facility-stat-tile rounded-xl px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">Open services</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{openServices}</p>
            </div>
            <div className="facility-stat-tile rounded-xl px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-200">On duty</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{onDutyCount}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-blue-200/80">
            Live data · Updated {formatLastUpdated(facility.lastDataUpdateAt)}
          </p>
        </div>
      </header>

      <nav className="mb-4 flex gap-2 overflow-x-auto xl:hidden">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollTo(item.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
              activeSection === item.id
                ? "bg-blue-600 text-white"
                : "facility-nav-pill"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mb-6 flex flex-wrap gap-2 lg:hidden">
        {facility.phone && (
          <a href={`tel:${facility.phone}`} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            <Phone className="h-4 w-4" /> Call
          </a>
        )}
        <button type="button" onClick={() => scrollTo("book")} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800">
          <Calendar className="h-4 w-4" /> Book
        </button>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* Main content */}
        <div className="min-w-0 space-y-8">
          <div className="hidden flex-wrap gap-2 lg:flex">
            {facility.phone && (
              <a href={`tel:${facility.phone}`} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
                <Phone className="h-4 w-4" /> Call now
              </a>
            )}
            <button type="button" onClick={() => scrollTo("book")} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-800 hover:bg-blue-100">
              <Calendar className="h-4 w-4" /> Book appointment
            </button>
            {facility.whatsapp && (
              <a href={`https://wa.me/${facility.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-medium text-green-800">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            )}
            {facility.latitude != null && facility.longitude != null && (
              <a href={`https://www.google.com/maps?q=${facility.latitude},${facility.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">
                <ExternalLink className="h-4 w-4" /> Directions
              </a>
            )}
          </div>

          <section id="services" className="scroll-mt-8">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Live services</h2>
                <p className="text-sm text-slate-500">Real-time availability by department</p>
              </div>
              <Activity className="h-5 w-5 text-blue-500" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {facility.services.map((svc) => {
                const meta = SERVICE_CATEGORIES.find((c) => c.value === svc.category);
                const Icon = serviceIcons[meta?.icon as keyof typeof serviceIcons] ?? Building2;
                return (
                  <div key={svc.id} className="facility-service-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon className="h-5 w-5" />
                      </span>
                      <StatusBadge status={svc.status} />
                    </div>
                    <p className="mt-3 font-semibold text-slate-900">{meta?.label ?? svc.category}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {svc.waitMinutes != null ? `~${svc.waitMinutes} min wait` : "No wait posted"}
                      {svc.notes ? ` · ${svc.notes}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {facility.physicians.length > 0 && (
            <section id="team" className="scroll-mt-8">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900">Care team</h2>
                <p className="text-sm text-slate-500">Physicians currently at this facility</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {facility.physicians.map((doc) => (
                  <li key={doc.id} className="facility-physician-card flex items-center gap-3 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      {physicianInitials(doc.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{doc.name}</p>
                      <p className="truncate text-sm text-slate-500">{doc.specialty}</p>
                    </div>
                    <StatusBadge status={doc.isOnDuty ? "OPEN" : "CLOSED"} label={doc.isOnDuty ? "On duty" : "Off duty"} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {facility.labItems.length > 0 && (
            <section id="labs" className="scroll-mt-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Laboratory</h2>
                  <p className="text-sm text-slate-500">{labAvailable} of {facility.labItems.length} tests available</p>
                </div>
                <FlaskConical className="h-5 w-5 text-blue-500" />
              </div>
              <div className="facility-section-card p-4">
                <div className="flex flex-wrap gap-2">
                  {facility.labItems.map((item) => (
                    <span key={item.id} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", item.available ? "bg-blue-50 text-blue-800 ring-1 ring-blue-100" : "bg-slate-100 text-slate-400 line-through")}>
                      {item.testName}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Mobile: hours + booking in main flow */}
          <div className="space-y-6 xl:hidden">
            <div id="hours" className="facility-section-card scroll-mt-8 p-5">
              <h2 className="text-lg font-semibold text-slate-900">Hours</h2>
              <p className="mt-2 text-sm text-slate-600">{facility.hours ?? "Contact facility for hours"}</p>
            </div>
            <div id="book" className="scroll-mt-8">
              <BookingPanel facility={facility} />
            </div>
          </div>
        </div>

        {/* Right — info + booking sidebar (desktop) */}
        <aside className="hidden min-w-0 xl:block">
          <div className="sticky top-8 space-y-4">
            {facility.queue && (
              <div className="facility-sidebar-card p-5">
                <div className="flex items-center gap-2 text-blue-600">
                  <Clock className="h-4 w-4" />
                  <p className="text-sm font-semibold">Queue</p>
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">~{facility.queue.estimatedWait} min</p>
                <p className="mt-1 text-sm text-slate-500">{facility.queue.queueCount} waiting</p>
              </div>
            )}

            <div id="hours" className="facility-sidebar-card scroll-mt-8 p-5">
              <div className="flex items-center gap-2 text-blue-600">
                <Building2 className="h-4 w-4" />
                <p className="text-sm font-semibold">Hours</p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {facility.hours ?? "Contact facility for opening hours"}
              </p>
              {facility.phone && (
                <a href={`tel:${facility.phone}`} className="mt-3 block text-sm font-medium text-blue-700 hover:underline">
                  {facility.phone}
                </a>
              )}
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Users className="h-3.5 w-3.5" />
                {onDutyCount} on duty
              </div>
            </div>

            <div id="book" className="scroll-mt-8">
              <BookingPanel facility={facility} compact />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
