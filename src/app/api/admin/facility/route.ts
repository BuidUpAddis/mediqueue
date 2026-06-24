import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession, AuthError, hashPassword } from "@/lib/auth";
import { ServiceCategory, ServiceStatus } from "@/generated/prisma/enums";

async function buildAnalytics(facilityId: string) {
  const now = Date.now();
  const days7 = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const days30 = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [searches7d, searches30d, events7d, bookingGroups, totalBookings30d] =
    await Promise.all([
      prisma.searchEvent.count({
        where: { facilityId, createdAt: { gte: days7 } },
      }),
      prisma.searchEvent.count({
        where: { facilityId, createdAt: { gte: days30 } },
      }),
      prisma.searchEvent.findMany({
        where: { facilityId, createdAt: { gte: days7 } },
        select: { createdAt: true, category: true },
      }),
      prisma.booking.groupBy({
        by: ["status"],
        where: { facilityId, createdAt: { gte: days30 } },
        _count: { _all: true },
      }),
      prisma.booking.count({
        where: { facilityId, createdAt: { gte: days30 } },
      }),
    ]);

  const dailyTrend = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - i));
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const count = events7d.filter((e) => {
      const t = new Date(e.createdAt).getTime();
      return t >= day.getTime() && t < next.getTime();
    }).length;
    return {
      label: day.toLocaleDateString("en-US", { weekday: "short" }),
      count,
    };
  });

  const maxDaily = Math.max(1, ...dailyTrend.map((d) => d.count));

  const byCategory = Object.values(ServiceCategory)
    .map((category) => ({
      category,
      count: events7d.filter((e) => e.category === category).length,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  const bookingsByStatus = Object.fromEntries(
    bookingGroups.map((g) => [g.status, g._count._all])
  );

  return {
    searches7d,
    searches30d,
    profileViews7d: searches7d,
    totalBookings30d,
    bookingsByStatus,
    dailyTrend,
    maxDaily,
    byCategory,
  };
}

export async function GET() {
  try {
    const session = await requireSession(["FACILITY_ADMIN"]);
    if (!session.facilityId) {
      return NextResponse.json({ error: "No facility" }, { status: 400 });
    }

    const facilityId = session.facilityId;

    const [facility, staff, issues, analytics] = await Promise.all([
      prisma.facility.findUnique({
        where: { id: facilityId },
        include: {
          physicians: { orderBy: { name: "asc" } },
          services: { orderBy: { category: "asc" } },
        },
      }),
      prisma.user.findMany({
        where: { facilityId, role: "STAFF", isActive: true },
        select: {
          id: true,
          name: true,
          email: true,
          staffRole: true,
          lastLoginAt: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.dataIssue.findMany({
        where: { facilityId, status: "OPEN" },
        orderBy: { createdAt: "desc" },
      }),
      buildAnalytics(facilityId),
    ]);

    return NextResponse.json({
      facility,
      staff,
      issues,
      searchCount: analytics.searches7d,
      analytics,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}

const profileSchema = z.object({
  name: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email().optional(),
  hours: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  specialties: z.array(z.string()).optional(),
  avgServiceMinutes: z.number().int().min(1).optional(),
});

const staffSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  pin: z.string().min(4).optional(),
  staffRole: z.enum(["DATA_UPDATER", "ADMIN"]).default("DATA_UPDATER"),
});

const serviceSchema = z.object({
  category: z.nativeEnum(ServiceCategory),
  status: z.nativeEnum(ServiceStatus).optional(),
  waitMinutes: z.number().int().min(0).optional(),
  notes: z.string().optional(),
  turnaroundHours: z.number().int().min(0).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["FACILITY_ADMIN"]);
    if (!session.facilityId) {
      return NextResponse.json({ error: "No facility" }, { status: 400 });
    }

    const facilityId = session.facilityId;
    const body = await request.json();
    const action = body.action as string;

    switch (action) {
      case "profile": {
        const data = profileSchema.parse(body);
        const { specialties, ...rest } = data;
        const facility = await prisma.facility.update({
          where: { id: facilityId },
          data: {
            ...rest,
            ...(specialties ? { specialties: JSON.stringify(specialties) } : {}),
            profileComplete: true,
          },
        });
        return NextResponse.json(facility);
      }
      case "add_staff": {
        const data = staffSchema.parse(body);
        const pinHash = data.pin ? await hashPassword(data.pin) : undefined;
        const user = await prisma.user.create({
          data: {
            name: data.name,
            email: data.email,
            role: "STAFF",
            staffRole: data.staffRole,
            facilityId,
            pinHash,
          },
          select: {
            id: true,
            name: true,
            email: true,
            staffRole: true,
            lastLoginAt: true,
          },
        });
        await prisma.facility.update({
          where: { id: facilityId },
          data: { staffAdded: true },
        });
        return NextResponse.json(user, { status: 201 });
      }
      case "remove_staff": {
        const userId = z.string().parse(body.userId);
        const user = await prisma.user.findFirst({
          where: { id: userId, facilityId, role: "STAFF", isActive: true },
        });
        if (!user) {
          return NextResponse.json({ error: "Staff not found" }, { status: 404 });
        }
        await prisma.user.update({
          where: { id: userId },
          data: { isActive: false, activeSession: null },
        });
        return NextResponse.json({ ok: true });
      }
      case "resolve_issue": {
        const issueId = z.string().parse(body.issueId);
        const status = z.enum(["RESOLVED", "DISMISSED"]).parse(body.status);
        const issue = await prisma.dataIssue.update({
          where: { id: issueId },
          data: { status, resolvedById: session.id },
        });
        return NextResponse.json(issue);
      }
      case "physician": {
        const op = body.op as "add" | "update" | "delete";
        if (op === "add") {
          const physician = await prisma.physician.create({
            data: {
              facilityId,
              name: z.string().min(1).parse(body.name),
              specialty: z.string().min(1).parse(body.specialty),
              schedule: body.schedule ?? null,
            },
          });
          return NextResponse.json(physician, { status: 201 });
        }
        const physicianId = z.string().parse(body.physicianId);
        if (op === "delete") {
          await prisma.booking.updateMany({
            where: { physicianId, facilityId },
            data: { physicianId: null },
          });
          await prisma.physician.deleteMany({
            where: { id: physicianId, facilityId },
          });
          return NextResponse.json({ ok: true });
        }
        const existing = await prisma.physician.findFirst({
          where: { id: physicianId, facilityId },
        });
        if (!existing) {
          return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
        }
        const physician = await prisma.physician.update({
          where: { id: physicianId },
          data: {
            name: z.string().min(1).parse(body.name),
            specialty: z.string().min(1).parse(body.specialty),
            schedule: body.schedule ?? null,
          },
        });
        return NextResponse.json(physician);
      }
      case "service": {
        const op = body.op as "add" | "remove" | "update";
        const data = serviceSchema.parse(body);

        if (op === "add") {
          const existing = await prisma.facilityService.findUnique({
            where: {
              facilityId_category: {
                facilityId,
                category: data.category,
              },
            },
          });
          if (existing) {
            return NextResponse.json({ error: "Service already exists" }, { status: 409 });
          }
          const service = await prisma.facilityService.create({
            data: {
              facilityId,
              category: data.category,
              status: data.status ?? ServiceStatus.CLOSED,
              waitMinutes: data.waitMinutes,
              notes: data.notes,
              turnaroundHours: data.turnaroundHours,
            },
          });
          return NextResponse.json(service, { status: 201 });
        }

        if (op === "remove") {
          await prisma.facilityService.deleteMany({
            where: { facilityId, category: data.category },
          });
          return NextResponse.json({ ok: true });
        }

        const service = await prisma.facilityService.update({
          where: {
            facilityId_category: {
              facilityId,
              category: data.category,
            },
          },
          data: {
            ...(data.status !== undefined ? { status: data.status } : {}),
            ...(data.waitMinutes !== undefined
              ? { waitMinutes: data.waitMinutes }
              : {}),
            ...(data.notes !== undefined ? { notes: data.notes } : {}),
            ...(data.turnaroundHours !== undefined
              ? { turnaroundHours: data.turnaroundHours }
              : {}),
          },
        });
        return NextResponse.json(service);
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
