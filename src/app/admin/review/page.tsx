import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { ReviewQueue } from "@/components/review-queue";
import { AdminPageHeader } from "@/components/admin-page-header";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);

  const tripFilter = admin
    ? {}
    : { trip: { members: { some: { userId: user!.id, role: { in: ["TRIP_OWNER", "TRIP_ADMIN"] as ("TRIP_OWNER" | "TRIP_ADMIN")[] } } } } };

  const [media, entries, revisions, events] = await Promise.all([
    prisma.media.findMany({
      where: { status: "PENDING", ...tripFilter },
      orderBy: { updatedAt: "asc" },
      include: { trip: { select: { title: true, slug: true } }, uploader: { select: { name: true } } },
    }),
    prisma.journalEntry.findMany({
      where: { status: "PENDING", ...tripFilter },
      orderBy: { updatedAt: "asc" },
      include: { trip: { select: { title: true, slug: true } }, author: { select: { name: true } } },
    }),
    prisma.revision.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { name: true } } },
    }),
    prisma.timelineEvent.findMany({
      where: { status: "PENDING", ...tripFilter },
      orderBy: { updatedAt: "asc" },
      include: { trip: { select: { title: true, slug: true } }, author: { select: { name: true } } },
    }),
  ]);

  return (
    <div>
      <AdminPageHeader chip="adm.chipPublication" title="admin.review" description="adm.review.subtitle" />

      <ReviewQueue
        media={JSON.parse(JSON.stringify(media))}
        entries={JSON.parse(JSON.stringify(entries))}
        revisions={JSON.parse(JSON.stringify(revisions))}
        events={JSON.parse(JSON.stringify(events))}
      />
    </div>
  );
}
