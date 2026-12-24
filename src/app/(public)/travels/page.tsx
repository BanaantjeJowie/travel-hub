import { prisma } from "@/lib/db";
import { TravelsView } from "@/components/travels-view";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reizen" };

export default async function TravelsPage() {
  const trips = await prisma.trip.findMany({
    where: { isPublic: true, isArchived: false },
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      coverKey: true,
      startDate: true,
      countries: true,
      author: { select: { id: true, name: true } },
      _count: {
        select: {
          media: { where: { status: "PUBLISHED" } },
          entries: { where: { status: "PUBLISHED" } },
        },
      },
    },
  });

  return <TravelsView trips={JSON.parse(JSON.stringify(trips))} />;
}
