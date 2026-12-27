import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { AdminDashboard } from "@/components/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);

  const [tripCount, pendingMedia, pendingEntries, pendingEvents, personCount, userCount] = await Promise.all([
    prisma.trip.count({ where: admin ? {} : { members: { some: { userId: user!.id } } } }),
    prisma.media.count({ where: { status: "PENDING" } }),
    prisma.journalEntry.count({ where: { status: "PENDING" } }),
    prisma.timelineEvent.count({ where: { status: "PENDING" } }),
    prisma.person.count(),
    prisma.user.count(),
  ]);

  const trips = await prisma.trip.findMany({
    where: admin ? {} : { members: { some: { userId: user!.id } } },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, slug: true, title: true, isPublic: true, isArchived: true, _count: { select: { media: true, members: true } } },
  });

  const stats = [
    { labelKey: "admin.trips" as const, value: tripCount },
    { labelKey: "adm.dash.pending" as const, value: pendingMedia + pendingEntries + pendingEvents },
    { labelKey: "admin.people" as const, value: personCount },
    ...(admin ? [{ labelKey: "admin.users" as const, value: userCount }] : []),
  ];

  return <AdminDashboard stats={stats} trips={JSON.parse(JSON.stringify(trips))} />;
}
