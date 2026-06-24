"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

type BookingDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  minDate: string;
  maxDate: string;
  compact?: boolean;
};

export function BookingDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  compact = false,
}: BookingDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(parseISO(value)));
  const containerRef = useRef<HTMLDivElement>(null);
  const labelId = useId();

  const min = startOfDay(parseISO(minDate));
  const max = startOfDay(parseISO(maxDate));
  const selected = startOfDay(parseISO(value));
  const today = startOfDay(new Date());

  useEffect(() => {
    setViewMonth(startOfMonth(parseISO(value)));
  }, [value]);

  useEffect(() => {
    if (!open) return;

    const onPointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const prevMonthEnd = endOfMonth(subMonths(viewMonth, 1));
  const nextMonthStart = startOfMonth(addMonths(viewMonth, 1));
  const canPrevMonth = !isBefore(prevMonthEnd, min);
  const canNextMonth = !isAfter(nextMonthStart, max);

  const pickDate = (day: Date) => {
    if (isBefore(day, min) || isAfter(day, max)) return;
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  };

  const quickPicks = [
    { label: "Today", day: today },
    { label: "Tomorrow", day: addDays(today, 1) },
    { label: format(addDays(today, 2), "EEE"), day: addDays(today, 2) },
  ].filter(({ day }) => !isBefore(day, min) && !isAfter(day, max));

  return (
    <div ref={containerRef} className="relative">
      <p id={labelId} className="mb-2 text-sm font-medium text-slate-700">
        Date
      </p>

      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-labelledby={labelId}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "booking-date-trigger group flex w-full items-center gap-3 rounded-2xl border text-left transition",
          open
            ? "border-blue-400 bg-blue-50/80 ring-4 ring-blue-500/15"
            : "border-blue-200/80 bg-gradient-to-r from-white via-blue-50/40 to-white hover:border-blue-300 hover:shadow-md hover:shadow-blue-500/10",
          compact ? "px-3 py-2.5" : "px-4 py-3"
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-600/30",
            compact ? "h-9 w-9" : "h-11 w-11"
          )}
        >
          <CalendarDays className={compact ? "h-4 w-4" : "h-5 w-5"} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600/80">
            Appointment day
          </span>
          <span
            className={cn(
              "block truncate font-semibold text-slate-900",
              compact ? "text-sm" : "text-base"
            )}
          >
            {format(selected, "EEEE, d MMMM")}
          </span>
        </span>

        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-blue-500 transition",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose appointment date"
          className="booking-date-popover absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-2xl shadow-blue-900/15"
        >
          <div className="booking-date-popover-header relative overflow-hidden px-4 py-3 text-white">
            <div className="relative flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!canPrevMonth}
                onClick={() => setViewMonth(subMonths(viewMonth, 1))}
                className="rounded-lg bg-white/15 p-1.5 transition hover:bg-white/25 disabled:opacity-30"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="text-center">
                <p className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
                  <Sparkles className="h-3 w-3" />
                  Pick a date
                </p>
                <p className="text-sm font-bold">{format(viewMonth, "MMMM yyyy")}</p>
              </div>

              <button
                type="button"
                disabled={!canNextMonth}
                onClick={() => setViewMonth(addMonths(viewMonth, 1))}
                className="rounded-lg bg-white/15 p-1.5 transition hover:bg-white/25 disabled:opacity-30"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="p-3">
            <div className="mb-2 grid grid-cols-7 gap-1">
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((label) => (
                <span
                  key={label}
                  className="py-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400"
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const inMonth = isSameMonth(day, viewMonth);
                const disabled = isBefore(day, min) || isAfter(day, max);
                const isSelected = isSameDay(day, selected);
                const isToday = isSameDay(day, today);

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickDate(day)}
                    className={cn(
                      "booking-date-cell relative flex h-9 items-center justify-center rounded-xl text-sm font-semibold transition",
                      !inMonth && "text-slate-300",
                      inMonth && !disabled && "text-slate-700 hover:bg-blue-50 hover:text-blue-800",
                      disabled && "cursor-not-allowed text-slate-300 opacity-40",
                      isSelected &&
                        "bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-md shadow-blue-600/35 hover:from-blue-600 hover:to-blue-500 hover:text-white",
                      isToday && !isSelected && "ring-2 ring-blue-300 ring-offset-1"
                    )}
                  >
                    {format(day, "d")}
                  </button>
                );
              })}
            </div>

            {quickPicks.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {quickPicks.map(({ label, day }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => pickDate(day)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-bold transition",
                      isSameDay(day, selected)
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-800 hover:bg-blue-100"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <input type="hidden" name="booking-date" value={value} readOnly />
      <p className="mt-2 text-xs text-slate-500">Tap to open calendar · up to 14 days ahead</p>
    </div>
  );
}
