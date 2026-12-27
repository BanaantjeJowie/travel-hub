import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = (process.env.SEED_OWNER_EMAIL ?? "owner@travelhub.local").toLowerCase();
  const password = process.env.SEED_OWNER_PASSWORD;
  const name = process.env.SEED_OWNER_NAME ?? "Hub Owner";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Owner ${email} bestaat al.`);
  } else {
    if (!password || password.length < 8) {
      throw new Error("Set SEED_OWNER_PASSWORD (min. 8 tekens) om de Hub Owner aan te maken.");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: { email, name, passwordHash, globalRole: "HUB_OWNER" },
    });
    console.log(`Hub Owner aangemaakt: ${email}`);
  }

  const tripSlug = "china-2027";
  const trip = await prisma.trip.findUnique({ where: { slug: tripSlug } });
  if (!trip) {
    const owner = await prisma.user.findUnique({ where: { email } });
    await prisma.trip.create({
      data: {
        slug: tripSlug,
        title: "VIVES China Tech Trip 2027",
        summary: "Bedrijfsbezoeken, steden en cultuur in China met VIVES.",
        description:
          "De VIVES China Tech Trip 2027 brengt studenten en docenten naar China voor bedrijfsbezoeken, technologie en cultuur. Deze reis wordt stap voor stap gedocumenteerd.",
        startDate: new Date("2027-03-01"),
        endDate: new Date("2027-03-14"),
        timezone: "Asia/Shanghai",
        countries: ["China"],
        cities: ["Shenzhen", "Xi'an", "Beijing"],
        isPublic: false,
        requireApproval: true,
        members: owner ? { create: { userId: owner.id, role: "TRIP_OWNER" } } : undefined,
      },
    });
    console.log("Reis china-2027 aangemaakt.");
  } else {
    console.log("Reis china-2027 bestaat al.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
