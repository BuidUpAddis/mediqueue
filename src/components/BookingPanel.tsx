"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { BookingDatePicker } from "@/components/BookingDatePicker";
import { AvailableTimePicker } from "@/components/AvailableTimePicker";
import type { BookingSlot } from "@/lib/bookings";
import type { FacilityWithDetails } from "@/lib/facilities";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { ServiceCategory } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

type Slot = BookingSlot;

export function BookingPanel({
  facility,
  compact = false,
}: {
  facility: FacilityWithDetails;
  compact?: boolean;
}) {
  const router = useRouter();
  const [date, setDate] = useState(format(startOfDay(new Date()), "yyyy-MM-dd"));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotReason, setSlotReason] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [category, setCategory] = useState<ServiceCategory>(ServiceCategory.PHYSICIAN);
  const [physicianId, setPhysicianId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const bookableCategories = SERVICE_CATEGORIES.filter((c) =>
    facility.services.some(
      (s) => s.category === c.value && s.status !== "CLOSED"
    )
  );

  useEffect(() => {
    setSlotsLoading(true);
    setSelectedTime(null);
    fetch(`/api/facilities/${facility.slug}/booking-slots?date=${date}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          throw new Error(data.error ?? "Could not load slots");
        }
        setSlots(data.slots ?? []);
        setAvailableCount(data.availableCount ?? 0);
        setSlotReason(data.reason ?? null);
      })
      .catch((err) => {
        setSlots([]);
        setAvailableCount(0);
        setSlotReason(
          err instanceof Error ? err.message : "Could not load slots"
        );
      })
      .finally(() => setSlotsLoading(false));
  }, [facility.slug, date]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) {
      setError("Choose a time slot");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilitySlug: facility.slug,
          physicianId: physicianId || undefined,
          patientName,
          patientPhone,
          patientEmail: patientEmail || undefined,
          category,
          scheduledAt: selectedTime,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Booking failed");
      router.push(`/bookings/${data.booking.reference}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
      setSubmitting(false);
    }
  };

  const minDate = format(startOfDay(new Date()), "yyyy-MM-dd");
  const maxDate = format(addDays(startOfDay(new Date()), 13), "yyyy-MM-dd");

  return (
    <section className={cn("facility-booking-shell", compact ? "p-4" : "p-5 sm:p-7")}>
      <div
        className={cn(
          "mb-5 flex gap-3 border-b border-blue-100 pb-4",
          compact ? "flex-col" : "flex-col sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex items-center justify-center rounded-xl bg-blue-600 text-white",
              compact ? "h-9 w-9" : "h-12 w-12 rounded-2xl shadow-md shadow-blue-600/25"
            )}
          >
            <Calendar className={compact ? "h-4 w-4" : "h-6 w-6"} />
          </span>
          <div>
            <h2 className={cn("font-semibold text-slate-900", compact ? "text-base" : "text-xl")}>
              Book appointment
            </h2>
            {!compact && (
              <p className="text-sm text-slate-500">Pick a slot — no account needed</p>
            )}
          </div>
        </div>
        {!compact && (
          <span className="inline-flex w-fit items-center rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
            Instant confirmation code
          </span>
        )}
      </div>

      <form onSubmit={submit} className="space-y-5">
        <BookingDatePicker
          value={date}
          onChange={setDate}
          minDate={minDate}
          maxDate={maxDate}
          compact={compact}
        />

        <AvailableTimePicker
          date={date}
          slots={slots}
          loading={slotsLoading}
          reason={slotReason}
          availableCount={availableCount}
          selectedTime={selectedTime}
          onSelect={setSelectedTime}
          compact={compact}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Service</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ServiceCategory)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {bookableCategories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          {facility.physicians.length > 0 && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Physician <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <select
                value={physicianId}
                onChange={(e) => setPhysicianId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Any available</option>
                {facility.physicians.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.specialty}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
            <input
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
            <input
              required
              type="tel"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="+250 7XX XXX XXX"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Email <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            type="email"
            value={patientEmail}
            onChange={(e) => setPatientEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Notes <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Reason for visit, symptoms, etc."
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting || !selectedTime}
          className="w-full rounded-lg bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Booking…" : "Confirm booking"}
        </button>
      </form>
    </section>
  );
}
