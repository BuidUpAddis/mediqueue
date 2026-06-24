import { prisma } from "@/lib/prisma";
import { FacilityStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

export const facilityInclude = {
  services: true,
  physicians: true,
  labItems: true,
  queue: true,
  appointment: true,
} satisfies Prisma.FacilityInclude;

export type FacilityWithDetails = Prisma.FacilityGetPayload<{
  include: typeof facilityInclude;
}>;

export async function getActiveFacilities(where?: Prisma.FacilityWhereInput) {
  return prisma.facility.findMany({
    where: {
      status: FacilityStatus.ACTIVE,
      ...where,
    },
    include: facilityInclude,
    orderBy: { name: "asc" },
  });
}

export async function getFacilityBySlug(slug: string) {
  return prisma.facility.findUnique({
    where: { slug },
    include: facilityInclude,
  });
}

export async function getFacilityById(id: string) {
  return prisma.facility.findUnique({
    where: { id },
    include: facilityInclude,
  });
}

export async function touchFacilityUpdate(facilityId: string, userId?: string) {
  await prisma.facility.update({
    where: { id: facilityId },
    data: {
      lastDataUpdateAt: new Date(),
      firstUpdatePosted: true,
    },
  });
  if (userId) {
    await prisma.user.update({
      where: { id: userId },
      data: { lastUpdateAt: new Date() },
    });
  }
}
