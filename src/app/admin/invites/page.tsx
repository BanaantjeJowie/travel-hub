import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { InvitesAdmin } from "@/components/invites-admin";
import { AdminPageHeader } from "@/components/admin-page-header";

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
      <AdminPageHeader chip="admin.hub" title="admin.invites" description="adm.invites.subtitle" />
      <InvitesAdmin invites={JSON.parse(JSON.stringify(invites))} trips={trips} />
    </div>
  );
}
