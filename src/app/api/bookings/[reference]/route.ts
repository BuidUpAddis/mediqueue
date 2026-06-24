import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { cancelBooking, getBookingByReference } from "@/lib/bookings";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { reference } = await params;
  const phone = request.nextUrl.searchParams.get("phone") ?? undefined;

  const booking = await getBookingByReference(reference, phone);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ booking });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  try {
    const { reference } = await params;
    const body = await request.json();
    const phone = z.object({ phone: z.string().min(9) }).parse(body).phone;

    const booking = await cancelBooking(reference, phone);
    return NextResponse.json({ booking });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not cancel booking";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
