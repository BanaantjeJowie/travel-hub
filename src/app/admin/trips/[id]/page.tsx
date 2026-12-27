import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip, isHubOwner } from "@/lib/rbac";
import { TripSettings } from "@/components/trip-settings";

export const dynamic = "force-dynamic";

export default async function AdminTripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) notFound();

  const canManage = await canManageTrip(user, id);
  if (!canManage) notFound();

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true } },
          person: { select: { id: true, displayName: true } },
        },
      },
      travelers: {
        include: { person: { select: { id: true, displayName: true, slug: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!trip) notFound();

  const [users, people] = await Promise.all([
    prisma.user.findMany({ select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
    prisma.person.findMany({ select: { id: true, displayName: true }, orderBy: { displayName: "asc" } }),
  ]);

  return (
    <TripSettings
      trip={JSON.parse(JSON.stringify(trip))}
      users={JSON.parse(JSON.stringify(users))}
      people={JSON.parse(JSON.stringify(people))}
      canManage={canManage}
      isHubOwner={isHubOwner(user)}
    />
  );
}
