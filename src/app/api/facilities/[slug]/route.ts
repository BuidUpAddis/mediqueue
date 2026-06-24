import { NextRequest, NextResponse } from "next/server";
import { getFacilityBySlug } from "@/lib/facilities";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const facility = await getFacilityBySlug(slug);

  if (!facility || facility.status !== "ACTIVE") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.searchEvent.create({
    data: { facilityId: facility.id },
  });

  return NextResponse.json(facility);
}
