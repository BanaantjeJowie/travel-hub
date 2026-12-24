import { prisma } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import { HomeView } from "@/components/home-view";

export const dynamic = "force-dynamic";

const tripSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  coverKey: true,
  startDate: true,
  endDate: true,
  countries: true,
  cities: true,
  author: { select: { id: true, name: true, avatarKey: true } },
  _count: {
    select: {
      media: { where: { status: "PUBLISHED" as const } },
      entries: { where: { status: "PUBLISHED" as const } },
    },
  },
};

export default async function HomePage() {
  const [settings, trips] = await Promise.all([
    getSiteSettings(),
    prisma.trip.findMany({
      where: { isPublic: true, isArchived: false },
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      take: 7,
      select: tripSelect,
    }),
  ]);

  const featured = trips.find((t) => t.id === settings.featuredTripId) ?? trips[0];
  const rest = trips.filter((t) => t.id !== featured?.id).slice(0, 6);

  return (
    <HomeView
      featured={JSON.parse(JSON.stringify(featured ?? null))}
      trips={JSON.parse(JSON.stringify(rest.length > 0 ? rest : trips))}
      headline={settings.homepageHeadline}
      subheadline={settings.homepageSubheadline}
    />
  );
}
