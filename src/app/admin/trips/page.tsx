import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { AdminTripsView } from "@/components/admin-trips-view";

export const dynamic = "force-dynamic";

export default async function AdminTripsPage() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);

  const trips = await prisma.trip.findMany({
    where: admin ? {} : { members: { some: { userId: user!.id } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      isPublic: true,
      isArchived: true,
      startDate: true,
      _count: { select: { media: true, members: true, entries: true } },
    },
  });

  return <AdminTripsView trips={JSON.parse(JSON.stringify(trips))} admin={admin} />;
}
