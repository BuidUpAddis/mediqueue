import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveFacilities } from "@/lib/facilities";
import { ServiceCategory, ServiceStatus } from "@/generated/prisma/enums";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim();
  const district = searchParams.get("district");
  const category = searchParams.get("category") as ServiceCategory | null;
  const openNow = searchParams.get("openNow") === "true";
  const lowWait = searchParams.get("lowWait") === "true";

  const facilities = await getActiveFacilities({
    ...(district ? { district } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { district: { contains: q } },
            { address: { contains: q } },
          ],
        }
      : {}),
    ...(category
      ? { services: { some: { category } } }
      : {}),
    ...(openNow
      ? { services: { some: { status: ServiceStatus.OPEN } } }
      : {}),
    ...(lowWait
      ? { queue: { estimatedWait: { lte: 30 } } }
      : {}),
  });

  await prisma.searchEvent.create({
    data: {
      district: district ?? undefined,
      category: category ?? undefined,
    },
  });

  return NextResponse.json(facilities);
}
