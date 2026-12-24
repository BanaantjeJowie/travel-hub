import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { LocationsAdmin } from "@/components/locations-admin";

export const dynamic = "force-dynamic";

export default async function AdminLocationsPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const locations = await prisma.location.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <span className="chip">Hubbeheer</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Locaties</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">
        Herbruikbare locaties die aan meerdere reizen gekoppeld kunnen worden.
      </p>
      <LocationsAdmin locations={JSON.parse(JSON.stringify(locations))} />
    </div>
  );
}
