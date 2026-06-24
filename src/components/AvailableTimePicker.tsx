"use client";

import { format, parseISO } from "date-fns";
import { Clock, Loader2 } from "lucide-react";
import type { BookingSlot } from "@/lib/bookings";
import { cn } from "@/lib/utils";

const STATUS_LABEL = {
  available: null,
  booked: "Booked",
  past: "Past",
  unavailable: "Full",
} as const;

function groupSlots(slots: BookingSlot[]) {
  const morning: BookingSlot[] = [];
  const afternoon: BookingSlot[] = [];

  for (const slot of slots) {
    const hour = parseISO(slot.time).getHours();
    if (hour < 12) morning.push(slot);
    else afternoon.push(slot);
  }

  return { morning, afternoon };
}

export function AvailableTimePicker({
  date,
  slots,
  loading,
  reason,
  availableCount,
  selectedTime,
  onSelect,
  compact = false,
}: {
  date: string;
  slots: BookingSlot[];
  loading: boolean;
  reason: string | null;
  availableCount: number;
  selectedTime: string | null;
  onSelect: (time: string) => void;
  compact?: boolean;
}) {
  const dateLabel = format(parseISO(date), "EEEE, d MMMM");
  const { morning, afternoon } = groupSlots(slots);

  const renderGroup = (title: string, group: BookingSlot[]) => {
    if (group.length === 0) return null;

    return (
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          {title}
        </p>
        <div
          className={cn(
            "grid gap-2",
            compact ? "grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-3"
          )}
        >
          {group.map((slot) => {
            const isSelected = selectedTime === slot.time;
            const statusLabel = STATUS_LABEL[slot.status];

            return (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => slot.available && onSelect(slot.time)}
                className={cn(
                  "booking-time-slot relative flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition",
                  slot.available &&
                    !isSelected &&
                    "border-blue-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50 hover:shadow-sm",
                  slot.available &&
                    isSelected &&
                    "border-blue-600 bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-md shadow-blue-600/30",
                  !slot.available &&
                    "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400"
                )}
              >
                <span className={cn("text-sm font-semibold tabular-nums", isSelected && "text-white")}>
                  {slot.label}
                </span>
                {statusLabel && (
                  <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide">
                    {statusLabel}
                  </span>
                )}
                {slot.available && !isSelected && (
                  <span className="mt-0.5 text-[10px] font-semibold text-emerald-600">Open</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/50 to-white p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">Available times</p>
            <p className="text-xs text-slate-500">{dateLabel}</p>
          </div>
        </div>
        {!loading && (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
              availableCount > 0
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-100 text-slate-500"
            )}
          >
            {availableCount} open
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading available times…
        </div>
      ) : slots.length === 0 ? (
        <p className="rounded-xl bg-white px-3 py-4 text-sm text-slate-600">
          {reason ?? "No times to show for this date."}
        </p>
      ) : (
        <div className="space-y-4">
          {availableCount === 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {reason ?? "All times are booked or past — try another date."}
            </p>
          )}
          {renderGroup("Morning", morning)}
          {renderGroup("Afternoon", afternoon)}
        </div>
      )}
    </div>
  );
}
