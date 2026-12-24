import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { InvitesAdmin } from "@/components/invites-admin";

export const dynamic = "force-dynamic";

export default async function AdminInvitesPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const [invites, trips] = await Promise.all([
    prisma.invitation.findMany({
      orderBy: { createdAt: "desc" },
      include: { trip: { select: { title: true } }, sentBy: { select: { name: true } } },
    }),
    prisma.trip.findMany({ select: { id: true, title: true }, orderBy: { title: "asc" } }),
  ]);

  return (
    <div>
      <span className="chip">Hubbeheer</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Uitnodigingen</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">
        Registratie is invite-only. Deel de uitnodigingslink met de ontvanger.
      </p>
      <InvitesAdmin invites={JSON.parse(JSON.stringify(invites))} trips={trips} />
    </div>
  );
}
