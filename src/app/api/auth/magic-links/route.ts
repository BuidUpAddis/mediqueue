import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signMagicLink } from "@/lib/auth";
import type { UserRole } from "@/generated/prisma/enums";

const ROLE_MAP: Record<string, UserRole> = {
  staff: "STAFF",
  admin: "FACILITY_ADMIN",
  super: "SUPER_ADMIN",
};

export async function GET(request: NextRequest) {
  const roleParam = request.nextUrl.searchParams.get("role");
  const role = roleParam ? ROLE_MAP[roleParam] : undefined;

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      ...(role ? { role } : {}),
    },
    include: {
      facility: {
        select: { name: true, facilityCode: true, district: true },
      },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    take: 24,
  });

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    request.nextUrl.origin;

  const links = users.map((user) => {
    const token = signMagicLink(user.id);
    const href = `${origin}/api/auth/callback?token=${encodeURIComponent(token)}`;

    let subtitle = user.email ?? "Instant access link";
    if (user.role === "STAFF" && user.facility) {
      subtitle = `${user.facility.name} · ${user.facility.facilityCode}`;
    } else if (user.facility) {
      subtitle = user.facility.name;
    }

    return {
      id: user.id,
      name: user.name,
      role: user.role,
      subtitle,
      district: user.facility?.district,
      href,
    };
  });

  return NextResponse.json({ links });
}
