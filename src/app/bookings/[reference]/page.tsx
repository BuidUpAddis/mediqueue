import { notFound } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { BookingConfirmation } from "@/components/BookingConfirmation";
import { getBookingByReference } from "@/lib/bookings";

export default async function BookingPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const booking = await getBookingByReference(reference);

  if (!booking) {
    notFound();
  }

  return (
    <PublicShell>
      <BookingConfirmation
        booking={{
          ...booking,
          scheduledAt: booking.scheduledAt.toISOString(),
        }}
      />
    </PublicShell>
  );
}
