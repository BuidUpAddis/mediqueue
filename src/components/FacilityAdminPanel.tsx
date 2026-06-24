"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Plus,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
  Layers,
  Pencil,
  X,
  Check,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import type { ServiceCategory, ServiceStatus, StaffRole } from "@/generated/prisma/enums";

type Physician = {
  id: string;
  name: string;
  specialty: string;
  schedule: string | null;
  isOnDuty: boolean;
};

type FacilityService = {
  id: string;
  category: ServiceCategory;
  status: ServiceStatus;
  waitMinutes: number | null;
  notes: string | null;
  turnaroundHours: number | null;
};

type StaffMember = {
  id: string;
  name: string;
  email: string | null;
  staffRole: StaffRole | null;
  lastLoginAt: string | null;
};

type Analytics = {
  searches7d: number;
  searches30d: number;
  profileViews7d: number;
  totalBookings30d: number;
  bookingsByStatus: Record<string, number>;
  dailyTrend: { label: string; count: number }[];
  maxDaily: number;
  byCategory: { category: ServiceCategory; count: number }[];
};

type AdminData = {
  facility: {
    id: string;
    name: string;
    address: string;
    phone: string | null;
    plan: string;
    district: string;
    physicians: Physician[];
    services: FacilityService[];
  };
  staff: StaffMember[];
  issues: Array<{ id: string; description: string | null; createdAt: string }>;
  searchCount: number;
  analytics: Analytics;
};

type Tab = "overview" | "staff" | "doctors" | "services" | "analytics";

const TABS: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "staff", label: "Reception", icon: Users },
  { id: "doctors", label: "Doctors", icon: Stethoscope },
  { id: "services", label: "Services", icon: Layers },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  DATA_UPDATER: "Reception",
  ADMIN: "Staff admin",
};

export function FacilityAdminPanel() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/admin/login");
  };

  const reload = useCallback(async () => {
    const res = await fetch("/api/admin/facility");
    if (res.status === 401) {
      router.push("/admin/login");
      return null;
    }
    const json = await res.json();
    setData(json);
    return json as AdminData;
  }, [router]);

  useEffect(() => {
    reload().catch(() => router.push("/admin/login"));
  }, [reload, router]);

  const patch = async (body: object) => {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/facility", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(err.error ?? "Something went wrong");
      setSaving(false);
      return false;
    }
    await reload();
    setSaving(false);
    return true;
  };

  const resolveIssue = async (issueId: string, status: "RESOLVED" | "DISMISSED") => {
    await patch({ action: "resolve_issue", issueId, status });
  };

  if (!data) {
    return (
      <PortalShell title="Facility admin" subtitle="Loading…" variant="admin" onLogout={logout}>
        <p className="text-center text-slate-500">Please wait</p>
      </PortalShell>
    );
  }

  const availableCategories = SERVICE_CATEGORIES.filter(
    (c) => !data.facility.services.some((s) => s.category === c.value)
  );

  return (
    <PortalShell
      title={data.facility.name}
      subtitle={`Facility admin · ${data.facility.district} · Plan: ${data.facility.plan}`}
      variant="admin"
      onLogout={logout}
    >
      <div className="mx-auto max-w-5xl space-y-5">
        <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                  tab === item.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {tab === "overview" && (
          <OverviewTab data={data} onResolve={resolveIssue} onGoTo={setTab} />
        )}
        {tab === "staff" && (
          <StaffTab staff={data.staff} saving={saving} onPatch={patch} />
        )}
        {tab === "doctors" && (
          <DoctorsTab physicians={data.facility.physicians} saving={saving} onPatch={patch} />
        )}
        {tab === "services" && (
          <ServicesTab
            services={data.facility.services}
            availableCategories={availableCategories}
            saving={saving}
            onPatch={patch}
          />
        )}
        {tab === "analytics" && <AnalyticsTab analytics={data.analytics} />}
      </div>
    </PortalShell>
  );
}

function OverviewTab({
  data,
  onResolve,
  onGoTo,
}: {
  data: AdminData;
  onResolve: (id: string, status: "RESOLVED" | "DISMISSED") => void;
  onGoTo: (tab: Tab) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Profile views (7d)", value: data.analytics.profileViews7d },
          { label: "Reception staff", value: data.staff.length },
          { label: "Doctors", value: data.facility.physicians.length },
          { label: "Services offered", value: data.facility.services.length },
        ].map((stat) => (
          <div key={stat.label} className="medical-card rounded-xl p-4">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { tab: "staff" as Tab, label: "Manage reception", desc: "Add or remove front desk staff" },
          { tab: "doctors" as Tab, label: "Manage doctors", desc: "Add physicians and specialties" },
          { tab: "services" as Tab, label: "Manage services", desc: "Enable labs, imaging, and more" },
        ].map((card) => (
          <button
            key={card.tab}
            type="button"
            onClick={() => onGoTo(card.tab)}
            className="medical-card rounded-xl p-4 text-left transition hover:border-blue-200 hover:shadow-md"
          >
            <p className="font-semibold text-slate-900">{card.label}</p>
            <p className="mt-1 text-sm text-slate-500">{card.desc}</p>
          </button>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Feedback inbox</h2>
        {data.issues.length === 0 ? (
          <p className="text-sm text-slate-500">No open issues.</p>
        ) : (
          <ul className="space-y-2">
            {data.issues.map((issue) => (
              <li
                key={issue.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
              >
                <div>
                  <p className="text-sm">{issue.description ?? "Stale data report"}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(issue.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onResolve(issue.id, "RESOLVED")}
                    className="rounded-lg bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolve(issue.id, "DISMISSED")}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  >
                    Dismiss
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StaffTab({
  staff,
  saving,
  onPatch,
}: {
  staff: StaffMember[];
  saving: boolean;
  onPatch: (body: object) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await onPatch({
      action: "add_staff",
      name: name.trim(),
      email: email.trim() || undefined,
      staffRole: "DATA_UPDATER",
    });
    if (ok) {
      setName("");
      setEmail("");
    }
  };

  const removeStaff = async (userId: string, staffName: string) => {
    if (!confirm(`Remove ${staffName} from reception staff?`)) return;
    await onPatch({ action: "remove_staff", userId });
  };

  return (
    <div className="space-y-6">
      <section className="medical-card rounded-xl p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <UserPlus className="h-5 w-5 text-blue-600" />
          Add reception staff
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          New staff appear on the staff login page with a magic link.
        </p>
        <form onSubmit={addStaff} className="mt-4 flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optional)"
            type="email"
            className="min-w-[180px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add staff
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Reception team ({staff.length})</h2>
        {staff.length === 0 ? (
          <p className="text-sm text-slate-500">No reception staff yet.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Last login</th>
                  <th className="px-4 py-2.5 font-medium" />
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{s.name}</p>
                      {s.email && <p className="text-xs text-slate-500">{s.email}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {s.staffRole ? STAFF_ROLE_LABELS[s.staffRole] : "Reception"}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {s.lastLoginAt
                        ? new Date(s.lastLoginAt).toLocaleString()
                        : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeStaff(s.id, s.name)}
                        disabled={saving}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function DoctorsTab({
  physicians,
  saving,
  onPatch,
}: {
  physicians: Physician[];
  saving: boolean;
  onPatch: (body: object) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [schedule, setSchedule] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSpecialty, setEditSpecialty] = useState("");
  const [editSchedule, setEditSchedule] = useState("");

  const addDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !specialty.trim()) return;
    const ok = await onPatch({
      action: "physician",
      op: "add",
      name: name.trim(),
      specialty: specialty.trim(),
      schedule: schedule.trim() || undefined,
    });
    if (ok) {
      setName("");
      setSpecialty("");
      setSchedule("");
    }
  };

  const startEdit = (doc: Physician) => {
    setEditingId(doc.id);
    setEditName(doc.name);
    setEditSpecialty(doc.specialty);
    setEditSchedule(doc.schedule ?? "");
  };

  const saveEdit = async (physicianId: string) => {
    const ok = await onPatch({
      action: "physician",
      op: "update",
      physicianId,
      name: editName.trim(),
      specialty: editSpecialty.trim(),
      schedule: editSchedule.trim() || undefined,
    });
    if (ok) setEditingId(null);
  };

  const removeDoctor = async (doc: Physician) => {
    if (!confirm(`Remove ${doc.name}? Existing bookings will be unassigned.`)) return;
    await onPatch({ action: "physician", op: "delete", physicianId: doc.id });
  };

  return (
    <div className="space-y-6">
      <section className="medical-card rounded-xl p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Stethoscope className="h-5 w-5 text-blue-600" />
          Add doctor
        </h2>
        <form onSubmit={addDoctor} className="mt-4 grid gap-2 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Doctor name"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            placeholder="Specialty"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder="Schedule (optional, e.g. Mon–Fri 9–17)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 sm:col-span-2 sm:w-fit"
          >
            <Plus className="h-4 w-4" />
            Add doctor
          </button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Doctors ({physicians.length})</h2>
        {physicians.length === 0 ? (
          <p className="text-sm text-slate-500">No doctors listed yet.</p>
        ) : (
          physicians.map((doc) => (
            <div
              key={doc.id}
              className="medical-card rounded-xl p-4"
            >
              {editingId === doc.id ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    value={editSpecialty}
                    onChange={(e) => setEditSpecialty(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    value={editSchedule}
                    onChange={(e) => setEditSchedule(e.target.value)}
                    placeholder="Schedule"
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
                  />
                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(doc.id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">{doc.name}</p>
                      <StatusBadge
                        status={doc.isOnDuty ? "OPEN" : "CLOSED"}
                        label={doc.isOnDuty ? "On duty" : "Off duty"}
                      />
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{doc.specialty}</p>
                    {doc.schedule && (
                      <p className="mt-1 text-xs text-slate-500">{doc.schedule}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDoctor(doc)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function ServicesTab({
  services,
  availableCategories,
  saving,
  onPatch,
}: {
  services: FacilityService[];
  availableCategories: typeof SERVICE_CATEGORIES;
  saving: boolean;
  onPatch: (body: object) => Promise<boolean>;
}) {
  const [addCategory, setAddCategory] = useState<ServiceCategory | "">(
    availableCategories[0]?.value ?? ""
  );

  useEffect(() => {
    if (!addCategory && availableCategories[0]) {
      setAddCategory(availableCategories[0].value);
    }
  }, [availableCategories, addCategory]);

  const addService = async () => {
    if (!addCategory) return;
    await onPatch({
      action: "service",
      op: "add",
      category: addCategory,
      status: "CLOSED",
    });
  };

  const removeService = async (category: ServiceCategory, label: string) => {
    if (!confirm(`Remove ${label} from your facility?`)) return;
    await onPatch({ action: "service", op: "remove", category });
  };

  const updateStatus = async (category: ServiceCategory, status: ServiceStatus) => {
    await onPatch({ action: "service", op: "update", category, status });
  };

  return (
    <div className="space-y-6">
      {availableCategories.length > 0 && (
        <section className="medical-card rounded-xl p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Add a service</h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose a service type to offer at your facility.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <select
              value={addCategory}
              onChange={(e) => setAddCategory(e.target.value as ServiceCategory)}
              className="filter-select min-w-[200px]"
            >
              {availableCategories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addService}
              disabled={saving || !addCategory}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add service
            </button>
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Active services ({services.length})</h2>
        {services.length === 0 ? (
          <p className="text-sm text-slate-500">No services configured yet.</p>
        ) : (
          services.map((svc) => {
            const label =
              SERVICE_CATEGORIES.find((c) => c.value === svc.category)?.label ??
              svc.category;
            return (
              <div
                key={svc.id}
                className="medical-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">{label}</p>
                  {svc.notes && (
                    <p className="mt-0.5 text-xs text-slate-500">{svc.notes}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1">
                    {(["OPEN", "LIMITED", "CLOSED"] as ServiceStatus[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => updateStatus(svc.category, s)}
                        disabled={saving}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium",
                          svc.status === s
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        )}
                      >
                        {s === "OPEN" ? "Open" : s === "LIMITED" ? "Limited" : "Closed"}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeService(svc.category, label)}
                    disabled={saving}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}

function AnalyticsTab({ analytics }: { analytics: Analytics }) {
  const bookingRows = [
    { key: "CONFIRMED", label: "Confirmed", color: "bg-blue-500" },
    { key: "PENDING", label: "Pending", color: "bg-amber-500" },
    { key: "COMPLETED", label: "Completed", color: "bg-emerald-500" },
    { key: "CANCELLED", label: "Cancelled", color: "bg-slate-400" },
    { key: "NO_SHOW", label: "No show", color: "bg-red-400" },
  ];

  const maxBookings = Math.max(
    1,
    ...bookingRows.map((r) => analytics.bookingsByStatus[r.key] ?? 0)
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Profile views (7 days)", value: analytics.profileViews7d },
          { label: "Profile views (30 days)", value: analytics.searches30d },
          { label: "Bookings (30 days)", value: analytics.totalBookings30d },
          {
            label: "Avg daily views",
            value: Math.round(analytics.searches7d / 7),
          },
        ].map((stat) => (
          <div key={stat.label} className="medical-card rounded-xl p-4">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="medical-card rounded-xl p-4 sm:p-5">
        <h2 className="text-lg font-semibold">Daily profile views (7 days)</h2>
        <div className="mt-6 flex items-end justify-between gap-2">
          {analytics.dailyTrend.map((day) => (
            <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
              <div
                className="w-full max-w-[2.5rem] rounded-t-md bg-blue-600 transition-all"
                style={{
                  height: `${Math.max(8, (day.count / analytics.maxDaily) * 120)}px`,
                }}
                title={`${day.count} views`}
              />
              <span className="text-[10px] font-medium text-slate-500">{day.label}</span>
              <span className="text-xs font-semibold tabular-nums text-slate-700">
                {day.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="medical-card rounded-xl p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Bookings by status (30 days)</h2>
          {analytics.totalBookings30d === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No bookings in the last 30 days.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {bookingRows.map((row) => {
                const count = analytics.bookingsByStatus[row.key] ?? 0;
                return (
                  <li key={row.key}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-600">{row.label}</span>
                      <span className="font-semibold tabular-nums">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn("h-full rounded-full", row.color)}
                        style={{ width: `${(count / maxBookings) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="medical-card rounded-xl p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Searches by service (7 days)</h2>
          {analytics.byCategory.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No category-filtered searches yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {analytics.byCategory.map((row) => {
                const label =
                  SERVICE_CATEGORIES.find((c) => c.value === row.category)?.label ??
                  row.category;
                const maxCat = analytics.byCategory[0]?.count ?? 1;
                return (
                  <li key={row.category}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-600">{label}</span>
                      <span className="font-semibold tabular-nums">{row.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${(row.count / maxCat) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
