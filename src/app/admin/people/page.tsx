import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { PeopleAdmin } from "@/components/people-admin";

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
      <span className="chip">Hubbeheer</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Personen</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">
        Personen bestaan onafhankelijk van accounts. Een persoon kan als reiziger aan reizen gekoppeld worden zonder
        ooit in te loggen.
      </p>
      <PeopleAdmin people={JSON.parse(JSON.stringify(people))} canManage={admin} />
    </div>
  );
}
