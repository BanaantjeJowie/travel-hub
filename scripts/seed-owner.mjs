import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const email = (process.env.SEED_OWNER_EMAIL ?? "owner@travelhub.local").toLowerCase();
const password = process.env.SEED_OWNER_PASSWORD;
if (!password || password.length < 8) {
  console.error("Set SEED_OWNER_PASSWORD (min. 8 tekens) voordat je dit script uitvoert.");
  process.exit(1);
}
const name = process.env.SEED_OWNER_NAME ?? "Hub Owner";

const existing = await prisma.user.findUnique({ where: { email } });
if (existing) {
  console.log(`Owner ${email} bestaat al.`);
} else {
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({ data: { email, name, passwordHash, globalRole: "HUB_OWNER" } });
  console.log(`Hub Owner aangemaakt: ${email}`);
}

const trip = await prisma.trip.findUnique({ where: { slug: "china-2027" } });
if (!trip) {
  const owner = await prisma.user.findUnique({ where: { email } });
  await prisma.trip.create({
    data: {
      slug: "china-2027",
      title: "VIVES China Tech Trip 2027",
      summary: "Bedrijfsbezoeken, steden en cultuur in China met VIVES.",
      description:
        "De VIVES China Tech Trip 2027 brengt studenten en docenten naar China voor bedrijfsbezoeken, technologie en cultuur.",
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

await prisma.$disconnect();
