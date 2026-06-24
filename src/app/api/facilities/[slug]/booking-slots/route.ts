import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlots } from "@/lib/bookings";
import { getFacilityBySlug } from "@/lib/facilities";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const date = request.nextUrl.searchParams.get("date");

    if (!date) {
      return NextResponse.json({ error: "date query param required" }, { status: 400 });
    }

    const facility = await getFacilityBySlug(slug);
    if (!facility || facility.status !== "ACTIVE") {
      return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    }

    const result = await getAvailableSlots(facility.id, date);
    return NextResponse.json(result);
  } catch (e) {
    console.error("booking-slots error:", e);
    return NextResponse.json(
      {
        error: "Could not load slots. Restart the dev server (npm run dev) after db changes.",
        slots: [],
        reason: "Server error",
      },
      { status: 500 }
    );
  }
}
