import {
  addDays,
  addMinutes,
  format,
  isAfter,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import { prisma } from "@/lib/prisma";
import {
  BookingStatus,
  ServiceCategory,
  ServiceStatus,
} from "@/generated/prisma/enums";

const SLOT_MINUTES = 30;
const DAY_START_HOUR = 8;
const DAY_END_HOUR = 17;
const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
];

export type BookingSlot = {
  time: string;
  label: string;
  available: boolean;
  status: "available" | "booked" | "past" | "unavailable";
};

export function generateBookingReference() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "MQ-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function getAvailableSlots(facilityId: string, dateInput: string) {
  const day = startOfDay(parseISO(dateInput));
  if (Number.isNaN(day.getTime())) {
    return { slots: [], reason: "Invalid date" as const };
  }

  const dayEnd = addDays(day, 1);
  const now = new Date();

  const facility = await prisma.facility.findUnique({
    where: { id: facilityId },
    include: {
      appointment: true,
      services: true,
    },
  });

  if (!facility) {
    return { slots: [], reason: "Facility not found" as const };
  }

  const existingBookings = await prisma.booking.findMany({
    where: {
      facilityId,
      scheduledAt: { gte: day, lt: dayEnd },
      status: { in: ACTIVE_BOOKING_STATUSES },
    },
    select: { scheduledAt: true },
  });

  const appointmentService = facility.services.find(
    (s) => s.category === ServiceCategory.APPOINTMENT
  );

  if (appointmentService?.status === ServiceStatus.CLOSED) {
    return { slots: [], reason: "Appointments closed" as const };
  }

  if (facility.appointment?.status === "FULL") {
    return { slots: [], reason: "No appointment slots today" as const };
  }

  const maxPerDay = facility.appointment?.openSlots ?? 10;
  if (existingBookings.length >= maxPerDay) {
    return { slots: [], reason: "Day is fully booked" as const };
  }

  const bookedTimes = new Set(
    existingBookings.map((b) => b.scheduledAt.getTime())
  );

  const remaining = maxPerDay - existingBookings.length;
  if (remaining <= 0) {
    return { slots: [], availableCount: 0, reason: "Day is fully booked" as const };
  }

  const slots: BookingSlot[] = [];
  let bookableLeft = remaining;
  let cursor = addMinutes(day, DAY_START_HOUR * 60);
  const end = addMinutes(day, DAY_END_HOUR * 60);

  while (isBefore(cursor, end)) {
    const past = !isAfter(cursor, now);
    const booked = bookedTimes.has(cursor.getTime());

    let status: BookingSlot["status"];
    let available = false;

    if (past) {
      status = "past";
    } else if (booked) {
      status = "booked";
    } else if (bookableLeft > 0) {
      status = "available";
      available = true;
      bookableLeft -= 1;
    } else {
      status = "unavailable";
    }

    slots.push({
      time: cursor.toISOString(),
      label: format(cursor, "h:mm a"),
      available,
      status,
    });
    cursor = addMinutes(cursor, SLOT_MINUTES);
  }

  const availableCount = slots.filter((s) => s.available).length;

  return {
    slots,
    availableCount,
    reason:
      availableCount === 0
        ? ("No available times for this date" as const)
        : null,
    remainingToday: remaining,
  };
}

export async function createBooking(input: {
  facilityId: string;
  physicianId?: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  category: ServiceCategory;
  scheduledAt: string;
  notes?: string;
}) {
  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new Error("Invalid appointment time");
  }

  if (scheduledAt <= new Date()) {
    throw new Error("Appointment must be in the future");
  }

  const facility = await prisma.facility.findUnique({
    where: { id: input.facilityId, status: "ACTIVE" },
    include: {
      appointment: true,
      services: true,
      physicians: true,
    },
  });

  if (!facility) {
    throw new Error("Facility not available");
  }

  const appointmentService = facility.services.find(
    (s) => s.category === ServiceCategory.APPOINTMENT
  );
  if (appointmentService?.status === ServiceStatus.CLOSED) {
    throw new Error("This facility is not accepting appointments");
  }

  if (input.physicianId) {
    const physician = facility.physicians.find((p) => p.id === input.physicianId);
    if (!physician) {
      throw new Error("Selected physician not found at this facility");
    }
  }

  const day = startOfDay(scheduledAt);
  const { slots } = await getAvailableSlots(input.facilityId, format(day, "yyyy-MM-dd"));
  const slotOk = slots.some(
    (s) => s.available && s.time === scheduledAt.toISOString()
  );
  if (!slotOk) {
    throw new Error("That time slot is no longer available");
  }

  let reference = generateBookingReference();
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.booking.findUnique({ where: { reference } });
    if (!existing) break;
    reference = generateBookingReference();
  }

  const booking = await prisma.booking.create({
    data: {
      reference,
      facilityId: input.facilityId,
      physicianId: input.physicianId,
      patientName: input.patientName.trim(),
      patientPhone: input.patientPhone.trim(),
      patientEmail: input.patientEmail?.trim() || null,
      category: input.category,
      scheduledAt,
      notes: input.notes?.trim() || null,
      status: BookingStatus.PENDING,
    },
    include: {
      facility: { select: { name: true, slug: true, address: true, phone: true } },
      physician: { select: { name: true, specialty: true } },
    },
  });

  return booking;
}

export async function getBookingByReference(reference: string, phone?: string) {
  const booking = await prisma.booking.findUnique({
    where: { reference: reference.toUpperCase() },
    include: {
      facility: {
        select: {
          name: true,
          slug: true,
          address: true,
          phone: true,
          district: true,
        },
      },
      physician: { select: { name: true, specialty: true } },
    },
  });

  if (!booking) return null;
  if (phone && booking.patientPhone.replace(/\D/g, "") !== phone.replace(/\D/g, "")) {
    return null;
  }
  return booking;
}

export async function cancelBooking(reference: string, phone: string) {
  const booking = await getBookingByReference(reference, phone);
  if (!booking) {
    throw new Error("Booking not found");
  }
  if (
    booking.status === BookingStatus.CANCELLED ||
    booking.status === BookingStatus.COMPLETED
  ) {
    throw new Error("This booking cannot be cancelled");
  }

  return prisma.booking.update({
    where: { id: booking.id },
    data: { status: BookingStatus.CANCELLED },
    include: {
      facility: { select: { name: true, slug: true } },
    },
  });
}

export async function getFacilityBookings(
  facilityId: string,
  from: Date = new Date()
) {
  return prisma.booking.findMany({
    where: {
      facilityId,
      scheduledAt: { gte: from },
      status: { in: ACTIVE_BOOKING_STATUSES },
    },
    include: {
      physician: { select: { name: true, specialty: true } },
    },
    orderBy: { scheduledAt: "asc" },
    take: 50,
  });
}
