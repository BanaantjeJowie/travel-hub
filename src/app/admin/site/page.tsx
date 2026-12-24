import { prisma } from "@/lib/db";
import { getSessionUser, isHubOwner } from "@/lib/rbac";
import { getSiteSettings } from "@/lib/settings";
import { SiteSettings } from "@/components/site-settings";

export const dynamic = "force-dynamic";

export default async function AdminSitePage() {
  const user = await getSessionUser();
  const settings = await getSiteSettings();
  const trips = await prisma.trip.findMany({
    where: { isArchived: false },
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    select: { id: true, title: true, slug: true, isPublic: true },
  });

  return (
    <SiteSettings
      locale={settings.locale}
      headline={settings.homepageHeadline}
      subheadline={settings.homepageSubheadline}
      featuredTripId={settings.featuredTripId}
      trips={trips}
      canEdit={isHubOwner(user)}
    />
  );
}
