import "dotenv/config";
import { PrismaClient, ServiceCategory, ServiceStatus } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth";
import { DEFAULT_LAB_TESTS } from "../src/lib/constants";

function createSeedClient() {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

  if (url.startsWith("file:")) {
    return {
      prisma: new PrismaClient({
        adapter: new PrismaBetterSqlite3({ url }),
      }),
    };
  }

  const pool = new Pool({ connectionString: url });
  return {
    prisma: new PrismaClient({ adapter: new PrismaPg(pool) }),
    pool,
  };
}

const { prisma, pool } = createSeedClient();

async function main() {
  await prisma.platformConfig.upsert({
    where: { id: "global" },
    create: {},
    update: {},
  });

  const superPassword = await hashPassword("superadmin123");
  await prisma.user.upsert({
    where: { email: "admin@mediqueue.rw" },
    create: {
      name: "Platform Admin",
      email: "admin@mediqueue.rw",
      passwordHash: superPassword,
      role: "SUPER_ADMIN",
    },
    update: {},
  });

  const facilities = [
    {
      name: "Kigali University Teaching Hospital (CHUK)",
      slug: "chuk",
      type: "HOSPITAL" as const,
      district: "Nyarugenge",
      address: "KN 4 Ave, Kigali",
      phone: "+250788123456",
      whatsapp: "+250788123456",
      facilityCode: "CHUK001",
      latitude: -1.9441,
      longitude: 30.0619,
      hours: "Open 24 hours",
      specialties: JSON.stringify(["General Medicine", "Surgery", "Pediatrics"]),
      physicians: [
        { name: "Dr. Jean Baptiste", specialty: "General Medicine" },
        { name: "Dr. Alice Uwimana", specialty: "Pediatrics" },
      ],
      queueCount: 12,
      services: {
        PHYSICIAN: ServiceStatus.OPEN,
        LAB: ServiceStatus.OPEN,
        IMAGING: ServiceStatus.LIMITED,
        APPOINTMENT: ServiceStatus.OPEN,
      },
    },
    {
      name: "King Faisal Hospital",
      slug: "king-faisal",
      type: "HOSPITAL" as const,
      district: "Gasabo",
      address: "KG 544 St, Kigali",
      phone: "+250788234567",
      whatsapp: "+250788234567",
      facilityCode: "KFH001",
      latitude: -1.9536,
      longitude: 30.1045,
      hours: "Mon–Sun 7:00–22:00",
      specialties: JSON.stringify(["Oncology", "Cardiology", "Dialysis"]),
      physicians: [{ name: "Dr. Patrick Nkurunziza", specialty: "Cardiology" }],
      queueCount: 5,
      services: {
        PHYSICIAN: ServiceStatus.OPEN,
        LAB: ServiceStatus.OPEN,
        IMAGING: ServiceStatus.OPEN,
        DIALYSIS: ServiceStatus.OPEN,
        FERTILITY: ServiceStatus.LIMITED,
        APPOINTMENT: ServiceStatus.OPEN,
      },
    },
    {
      name: "Legacy Clinics Remera",
      slug: "legacy-remera",
      type: "CLINIC" as const,
      district: "Gasabo",
      address: "KG 11 Ave, Remera",
      phone: "+250788345678",
      facilityCode: "LGC001",
      latitude: -1.9596,
      longitude: 30.1265,
      hours: "Mon–Sat 8:00–18:00",
      specialties: JSON.stringify(["Family Medicine", "Laboratory"]),
      physicians: [{ name: "Dr. Marie Claire", specialty: "Family Medicine" }],
      queueCount: 2,
      services: {
        PHYSICIAN: ServiceStatus.OPEN,
        LAB: ServiceStatus.OPEN,
        APPOINTMENT: ServiceStatus.OPEN,
      },
    },
    {
      name: "Rwanda Fertility Centre",
      slug: "rwanda-fertility",
      type: "SPECIALIST_CENTER" as const,
      district: "Kicukiro",
      address: "KK 15 Ave, Kicukiro",
      phone: "+250788456789",
      facilityCode: "RFC001",
      latitude: -1.9706,
      longitude: 30.1044,
      hours: "Mon–Fri 8:00–17:00",
      specialties: JSON.stringify(["Fertility", "Gynecology"]),
      physicians: [
        { name: "Dr. Emmanuel Habimana", specialty: "Fertility Specialist" },
      ],
      queueCount: 1,
      services: {
        PHYSICIAN: ServiceStatus.LIMITED,
        FERTILITY: ServiceStatus.OPEN,
        LAB: ServiceStatus.OPEN,
        APPOINTMENT: ServiceStatus.LIMITED,
      },
    },
  ];

  for (const f of facilities) {
    const { physicians, queueCount, services, ...data } = f;

    const facility = await prisma.facility.upsert({
      where: { slug: data.slug },
      create: {
        ...data,
        status: "ACTIVE",
        plan: data.slug === "king-faisal" ? "PREMIUM" : "FREE",
        profileComplete: true,
        firstUpdatePosted: true,
        staffAdded: true,
        lastDataUpdateAt: new Date(),
        services: {
          create: Object.values(ServiceCategory).map((category) => ({
            category,
            status: services[category as keyof typeof services] ?? ServiceStatus.CLOSED,
            waitMinutes:
              services[category as keyof typeof services] === ServiceStatus.OPEN
                ? 15
                : undefined,
          })),
        },
        queue: {
          create: {
            queueCount,
            estimatedWait: queueCount * 15,
            utilisation:
              queueCount > 10 ? "HIGH" : queueCount > 5 ? "MODERATE" : "LOW",
          },
        },
        appointment: { create: { status: "AVAILABLE", openSlots: 5 } },
        labItems: {
          create: DEFAULT_LAB_TESTS.map((testName) => ({
            testName,
            available: true,
          })),
        },
        physicians: {
          create: physicians.map((p) => ({ ...p, isOnDuty: true })),
        },
      },
      update: {
        lastDataUpdateAt: new Date(),
      },
    });

    const staffPin = await hashPassword("1234");
    const adminPassword = await hashPassword("admin123");

    await prisma.user.upsert({
      where: { email: `staff@${data.slug}.rw` },
      create: {
        name: `${data.name} Coordinator`,
        email: `staff@${data.slug}.rw`,
        role: "STAFF",
        staffRole: "DATA_UPDATER",
        facilityId: facility.id,
        pinHash: staffPin,
      },
      update: { pinHash: staffPin },
    });

    await prisma.user.upsert({
      where: { email: `admin@${data.slug}.rw` },
      create: {
        name: `${data.name} Admin`,
        email: `admin@${data.slug}.rw`,
        passwordHash: adminPassword,
        role: "FACILITY_ADMIN",
        facilityId: facility.id,
      },
      update: { passwordHash: adminPassword },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool?.end();
  });
