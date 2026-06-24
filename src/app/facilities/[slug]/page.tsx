import { notFound } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { FacilityDetail } from "@/components/FacilityDetail";
import { getFacilityBySlug } from "@/lib/facilities";

export default async function FacilityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const facility = await getFacilityBySlug(slug);

  if (!facility || facility.status !== "ACTIVE") {
    notFound();
  }

  return (
    <PublicShell wide>
      <FacilityDetail facility={facility} />
    </PublicShell>
  );
}
