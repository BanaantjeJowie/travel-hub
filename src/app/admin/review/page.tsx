import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { ReviewQueue } from "@/components/review-queue";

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
      <span className="chip">Publicatie</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Beoordelen</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">
        Bijdragen die wachten op goedkeuring. Goedgekeurde inhoud wordt publiek zodra de reis openbaar is.
      </p>

      <ReviewQueue
        media={JSON.parse(JSON.stringify(media))}
        entries={JSON.parse(JSON.stringify(entries))}
        revisions={JSON.parse(JSON.stringify(revisions))}
        events={JSON.parse(JSON.stringify(events))}
      />
    </div>
  );
}
