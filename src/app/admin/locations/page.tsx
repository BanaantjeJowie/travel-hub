import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { LocationsAdmin } from "@/components/locations-admin";
import { AdminPageHeader } from "@/components/admin-page-header";

export const dynamic = "force-dynamic";

export default async function AdminLocationsPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const locations = await prisma.location.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <AdminPageHeader chip="admin.hub" title="admin.locations" description="adm.locations.subtitle" />
      <LocationsAdmin locations={JSON.parse(JSON.stringify(locations))} />
    </div>
  );
}
