"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { CalendarCheck, MapPin, Phone, User } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import type { BookingStatus, ServiceCategory } from "@/generated/prisma/enums";

type BookingView = {
  reference: string;
  patientName: string;
  patientPhone: string;
  category: ServiceCategory;
  scheduledAt: string;
  status: BookingStatus;
  notes: string | null;
  facility: {
    name: string;
    slug: string;
    address: string;
    phone: string | null;
    district: string;
  };
  physician: { name: string; specialty: string } | null;
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "No show",
};

export function BookingConfirmation({ booking }: { booking: BookingView }) {
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(booking.status === "CANCELLED");
  const [error, setError] = useState("");

  const serviceLabel =
    SERVICE_CATEGORIES.find((c) => c.value === booking.category)?.label ??
    booking.category;

  const cancel = async () => {
    if (!confirm("Cancel this appointment?")) return;
    setCancelling(true);
    setError("");
    try {
      const res = await fetch(`/api/bookings/${booking.reference}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: booking.patientPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not cancel");
      setCancelled(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not cancel");
    }
    setCancelling(false);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <CalendarCheck className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-slate-900">Booking confirmed</h1>
        <p className="mt-1 text-sm text-slate-500">Save your reference code</p>
        <p className="mt-4 font-mono text-2xl font-bold tracking-wider text-blue-700">
          {booking.reference}
        </p>
        <p
          className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium ${
            cancelled
              ? "bg-slate-100 text-slate-600"
              : booking.status === "CONFIRMED"
                ? "bg-green-50 text-green-800"
                : "bg-amber-50 text-amber-800"
          }`}
        >
          {cancelled ? STATUS_LABELS.CANCELLED : STATUS_LABELS[booking.status]}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 text-sm">
        <Row icon={User} label="Patient" value={booking.patientName} />
        <Row
          icon={CalendarCheck}
          label="When"
          value={format(new Date(booking.scheduledAt), "EEEE, d MMMM · h:mm a")}
        />
        <Row icon={MapPin} label="Where" value={`${booking.facility.name}, ${booking.facility.district}`} />
        <p className="pl-7 text-slate-500">{booking.facility.address}</p>
        <Row icon={CalendarCheck} label="Service" value={serviceLabel} />
        {booking.physician && (
          <Row
            icon={User}
            label="Physician"
            value={`${booking.physician.name} · ${booking.physician.specialty}`}
          />
        )}
        {booking.facility.phone && (
          <Row icon={Phone} label="Facility phone" value={booking.facility.phone} />
        )}
        {booking.notes && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">{booking.notes}</p>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/facilities/${booking.facility.slug}`}
          className="flex-1 rounded-lg border border-slate-200 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View facility
        </Link>
        {!cancelled && booking.status !== "COMPLETED" && (
          <button
            type="button"
            onClick={cancel}
            disabled={cancelling}
            className="flex-1 rounded-lg border border-red-200 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {cancelling ? "Cancelling…" : "Cancel booking"}
          </button>
        )}
        <Link
          href="/"
          className="flex-1 rounded-lg bg-blue-600 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to search
        </Link>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="font-medium text-slate-900">{value}</p>
      </div>
    </div>
  );
}
