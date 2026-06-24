import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createBooking } from "@/lib/bookings";
import { getFacilityBySlug } from "@/lib/facilities";
import { ServiceCategory } from "@/generated/prisma/enums";

const createSchema = z.object({
  facilitySlug: z.string().min(1),
  physicianId: z.string().optional(),
  patientName: z.string().min(2).max(120),
  patientPhone: z.string().min(9).max(20),
  patientEmail: z.string().email().optional().or(z.literal("")),
  category: z.nativeEnum(ServiceCategory).default(ServiceCategory.PHYSICIAN),
  scheduledAt: z.string().datetime(),
  notes: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = createSchema.parse(await request.json());
    const facility = await getFacilityBySlug(body.facilitySlug);

    if (!facility || facility.status !== "ACTIVE") {
      return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    }

    const booking = await createBooking({
      facilityId: facility.id,
      physicianId: body.physicianId,
      patientName: body.patientName,
      patientPhone: body.patientPhone,
      patientEmail: body.patientEmail || undefined,
      category: body.category,
      scheduledAt: body.scheduledAt,
      notes: body.notes,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not create booking";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
