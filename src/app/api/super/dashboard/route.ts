import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession, AuthError, hashPassword } from "@/lib/auth";
import {
  FacilityStatus,
  FacilityType,
  SubscriptionPlan,
  ServiceCategory,
  ServiceStatus,
} from "@/generated/prisma/enums";
import { DEFAULT_LAB_TESTS } from "@/lib/constants";
import { isDataStale } from "@/lib/utils";

export async function GET() {
  try {
    await requireSession(["SUPER_ADMIN"]);

    const [
      facilities,
      totalQueries,
      activeFacilities,
      premiumCount,
      config,
    ] = await Promise.all([
      prisma.facility.findMany({
        include: {
          users: { select: { id: true, role: true } },
          queue: true,
          _count: { select: { searchEvents: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.searchEvent.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.facility.count({ where: { status: FacilityStatus.ACTIVE } }),
      prisma.facility.count({ where: { plan: SubscriptionPlan.PREMIUM } }),
      prisma.platformConfig.findUnique({ where: { id: "global" } }),
    ]);

    const staleThreshold = config?.staleDataThresholdHrs ?? 6;
    const staleFacilities = facilities.filter((f) =>
      isDataStale(f.lastDataUpdateAt, staleThreshold)
    );

    return NextResponse.json({
      facilities,
      stats: {
        totalFacilities: facilities.length,
        activeFacilities,
        weeklyQueries: totalQueries,
        premiumFacilities: premiumCount,
        mrr: premiumCount * (config?.premiumPriceRwf ?? 50000),
        staleCount: staleFacilities.length,
        dataFreshnessScore:
          facilities.length === 0
            ? 100
            : Math.round(
                ((facilities.length - staleFacilities.length) /
                  facilities.length) *
                  100
              ),
      },
      config,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}

const facilitySchema = z.object({
  name: z.string(),
  slug: z.string(),
  type: z.nativeEnum(FacilityType),
  district: z.string(),
  address: z.string(),
  phone: z.string().optional(),
  facilityCode: z.string(),
  plan: z.nativeEnum(SubscriptionPlan).optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireSession(["SUPER_ADMIN"]);
    const data = facilitySchema.parse(await request.json());

    const facility = await prisma.facility.create({
      data: {
        ...data,
        status: FacilityStatus.PENDING,
        plan: data.plan ?? SubscriptionPlan.FREE,
        services: {
          create: Object.values(ServiceCategory).map((category) => ({
            category,
            status: ServiceStatus.CLOSED,
          })),
        },
        queue: { create: {} },
        appointment: { create: {} },
        labItems: {
          create: DEFAULT_LAB_TESTS.map((testName) => ({ testName })),
        },
      },
    });

    return NextResponse.json(facility, { status: 201 });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["SUPER_ADMIN"]);
    const body = await request.json();
    const action = body.action as string;

    switch (action) {
      case "facility_status": {
        const facility = await prisma.facility.update({
          where: { id: z.string().parse(body.facilityId) },
          data: { status: z.nativeEnum(FacilityStatus).parse(body.status) },
        });
        await prisma.auditLog.create({
          data: {
            userId: session.id,
            action: "facility_status",
            details: JSON.stringify(body),
          },
        });
        return NextResponse.json(facility);
      }
      case "facility_plan": {
        const facility = await prisma.facility.update({
          where: { id: z.string().parse(body.facilityId) },
          data: { plan: z.nativeEnum(SubscriptionPlan).parse(body.plan) },
        });
        return NextResponse.json(facility);
      }
      case "config": {
        const config = await prisma.platformConfig.upsert({
          where: { id: "global" },
          create: {
            staleDataThresholdHrs: body.staleDataThresholdHrs ?? 6,
            reminderFrequencyHrs: body.reminderFrequencyHrs ?? 4,
            premiumPriceRwf: body.premiumPriceRwf ?? 50000,
            faqUrl: body.faqUrl,
            privacyUrl: body.privacyUrl,
            termsUrl: body.termsUrl,
          },
          update: {
            ...(body.staleDataThresholdHrs !== undefined
              ? { staleDataThresholdHrs: body.staleDataThresholdHrs }
              : {}),
            ...(body.reminderFrequencyHrs !== undefined
              ? { reminderFrequencyHrs: body.reminderFrequencyHrs }
              : {}),
            ...(body.premiumPriceRwf !== undefined
              ? { premiumPriceRwf: body.premiumPriceRwf }
              : {}),
            ...(body.faqUrl !== undefined ? { faqUrl: body.faqUrl } : {}),
            ...(body.privacyUrl !== undefined
              ? { privacyUrl: body.privacyUrl }
              : {}),
            ...(body.termsUrl !== undefined ? { termsUrl: body.termsUrl } : {}),
          },
        });
        return NextResponse.json(config);
      }
      case "create_admin": {
        const passwordHash = await hashPassword(
          z.string().parse(body.password)
        );
        const user = await prisma.user.create({
          data: {
            name: z.string().parse(body.name),
            email: z.string().email().parse(body.email),
            passwordHash,
            role: "SUPER_ADMIN",
          },
        });
        return NextResponse.json(user, { status: 201 });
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
