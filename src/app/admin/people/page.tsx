import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { PeopleAdmin } from "@/components/people-admin";
import { AdminPageHeader } from "@/components/admin-page-header";

export const dynamic = "force-dynamic";

export default async function AdminPeoplePage() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);
  const people = await prisma.person.findMany({
    orderBy: { displayName: "asc" },
    include: { _count: { select: { tripMembers: true, travelerTrips: true } } },
  });

  return (
    <div>
      <AdminPageHeader chip="admin.hub" title="admin.people" description="adm.people.subtitle" />
      <PeopleAdmin people={JSON.parse(JSON.stringify(people))} canManage={admin} />
    </div>
  );
}
