import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession, AuthError } from "@/lib/auth";
import { touchFacilityUpdate } from "@/lib/facilities";
import { emitFacilityUpdate } from "@/lib/realtime";
import { getFacilityBookings } from "@/lib/bookings";
import {
  ServiceCategory,
  ServiceStatus,
  AppointmentSlotStatus,
  BookingStatus,
} from "@/generated/prisma/enums";
import {
  calcEstimatedWait,
  utilisationFromQueue,
} from "@/lib/utils";

const serviceSchema = z.object({
  category: z.nativeEnum(ServiceCategory),
  status: z.nativeEnum(ServiceStatus).optional(),
  waitMinutes: z.number().int().min(0).optional(),
  notes: z.string().optional(),
});

const queueSchema = z.object({
  queueCount: z.number().int().min(0),
});

const physicianSchema = z.object({
  physicianId: z.string(),
  isOnDuty: z.boolean(),
});

const labSchema = z.object({
  testName: z.string(),
  available: z.boolean(),
});

const appointmentSchema = z.object({
  status: z.nativeEnum(AppointmentSlotStatus),
  nextAvailableAt: z.string().datetime().optional(),
  openSlots: z.number().int().min(0).optional(),
});

const pauseSchema = z.object({
  minutes: z.number().int().min(1).max(120),
});

export async function GET() {
  try {
    const session = await requireSession(["STAFF", "FACILITY_ADMIN"]);
    if (!session.facilityId) {
      return NextResponse.json({ error: "No facility" }, { status: 400 });
    }

    const facility = await prisma.facility.findUnique({
      where: { id: session.facilityId },
      include: {
        services: true,
        physicians: true,
        labItems: true,
        queue: true,
        appointment: true,
      },
    });

    const bookings = facility
      ? await getFacilityBookings(session.facilityId)
      : [];

    return NextResponse.json({ ...facility, bookings });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["STAFF", "FACILITY_ADMIN"]);
    if (!session.facilityId) {
      return NextResponse.json({ error: "No facility" }, { status: 400 });
    }

    const body = await request.json();
    const action = body.action as string;
    const facilityId = session.facilityId;

    const facility = await prisma.facility.findUnique({
      where: { id: facilityId },
    });
    if (!facility) {
      return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    }

    if (
      action !== "resume" &&
      facility.updatesPausedUntil &&
      facility.updatesPausedUntil > new Date()
    ) {
      return NextResponse.json(
        {
          error: "Updates are paused. Resume to continue editing.",
          updatesPausedUntil: facility.updatesPausedUntil.toISOString(),
        },
        { status: 423 }
      );
    }

    switch (action) {
      case "service": {
        const data = serviceSchema.parse(body);
        await prisma.facilityService.upsert({
          where: {
            facilityId_category: {
              facilityId,
              category: data.category,
            },
          },
          create: {
            facilityId,
            category: data.category,
            status: data.status ?? ServiceStatus.OPEN,
            waitMinutes: data.waitMinutes,
            notes: data.notes,
          },
          update: {
            ...(data.status !== undefined ? { status: data.status } : {}),
            ...(data.waitMinutes !== undefined
              ? { waitMinutes: data.waitMinutes }
              : {}),
            ...(data.notes !== undefined ? { notes: data.notes } : {}),
          },
        });
        break;
      }
      case "queue": {
        const data = queueSchema.parse(body);
        const estimatedWait = calcEstimatedWait(
          data.queueCount,
          facility.avgServiceMinutes
        );
        const utilisation = utilisationFromQueue(data.queueCount);
        await prisma.queueStatus.upsert({
          where: { facilityId },
          create: {
            facilityId,
            queueCount: data.queueCount,
            estimatedWait,
            utilisation,
          },
          update: {
            queueCount: data.queueCount,
            estimatedWait,
            utilisation,
          },
        });
        break;
      }
      case "queue_delta": {
        const delta = z.number().int().parse(body.delta);
        const current = await prisma.queueStatus.findUnique({
          where: { facilityId },
        });
        const queueCount = Math.max(0, (current?.queueCount ?? 0) + delta);
        const estimatedWait = calcEstimatedWait(
          queueCount,
          facility.avgServiceMinutes
        );
        await prisma.queueStatus.upsert({
          where: { facilityId },
          create: {
            facilityId,
            queueCount,
            estimatedWait,
            utilisation: utilisationFromQueue(queueCount),
          },
          update: {
            queueCount,
            estimatedWait,
            utilisation: utilisationFromQueue(queueCount),
          },
        });
        break;
      }
      case "physician": {
        const data = physicianSchema.parse(body);
        await prisma.physician.updateMany({
          where: { id: data.physicianId, facilityId },
          data: { isOnDuty: data.isOnDuty },
        });
        break;
      }
      case "lab": {
        const data = labSchema.parse(body);
        await prisma.facilityLabItem.upsert({
          where: {
            facilityId_testName: { facilityId, testName: data.testName },
          },
          create: {
            facilityId,
            testName: data.testName,
            available: data.available,
          },
          update: { available: data.available },
        });
        break;
      }
      case "appointment": {
        const data = appointmentSchema.parse(body);
        await prisma.appointmentAvailability.upsert({
          where: { facilityId },
          create: {
            facilityId,
            status: data.status,
            nextAvailableAt: data.nextAvailableAt
              ? new Date(data.nextAvailableAt)
              : undefined,
            openSlots: data.openSlots,
          },
          update: {
            status: data.status,
            ...(data.nextAvailableAt
              ? { nextAvailableAt: new Date(data.nextAvailableAt) }
              : {}),
            ...(data.openSlots !== undefined
              ? { openSlots: data.openSlots }
              : {}),
          },
        });
        break;
      }
      case "pause": {
        const data = pauseSchema.parse(body);
        await prisma.facility.update({
          where: { id: facilityId },
          data: {
            updatesPausedUntil: new Date(Date.now() + data.minutes * 60 * 1000),
          },
        });
        break;
      }
      case "resume": {
        await prisma.facility.update({
          where: { id: facilityId },
          data: { updatesPausedUntil: null },
        });
        break;
      }
      case "booking_status": {
        const data = z
          .object({
            bookingId: z.string(),
            status: z.nativeEnum(BookingStatus),
          })
          .parse(body);
        await prisma.booking.updateMany({
          where: { id: data.bookingId, facilityId },
          data: { status: data.status },
        });
        break;
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    await touchFacilityUpdate(facilityId, session.id);
    emitFacilityUpdate(facilityId);

    const updated = await prisma.facility.findUnique({
      where: { id: facilityId },
      include: {
        services: true,
        physicians: true,
        labItems: true,
        queue: true,
        appointment: true,
      },
    });

    const bookings = await getFacilityBookings(facilityId);

    return NextResponse.json({ ...updated, bookings });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
