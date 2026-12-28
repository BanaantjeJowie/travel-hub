import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canViewTrip } from "@/lib/rbac";
import { TripTimeline } from "@/components/trip-timeline";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const trip = await prisma.trip.findUnique({
    where: { slug },
    select: { id: true, title: true, summary: true, coverKey: true, isPublic: true, isArchived: true },
  });
  if (!trip || !trip.isPublic || trip.isArchived) return { title: "Travel Hub" };
  const image = trip.coverKey ? `/api/trips/${trip.id}/cover/file` : undefined;
  return {
    title: trip.title,
    description: trip.summary ?? undefined,
    openGraph: {
      title: trip.title,
      description: trip.summary ?? undefined,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default async function TravelDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = await prisma.trip.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      intro: true,
      info: true,
      coverKey: true,
      startDate: true,
      endDate: true,
      countries: true,
      cities: true,
      isPublic: true,
      requireApproval: true,
      author: { select: { id: true, name: true, avatarKey: true } },
    },
  });

  if (!trip) notFound();

  const user = await getSessionUser();
  const canView = await canViewTrip(user, trip.id);
  if (!canView) notFound();

  const canEdit = await canPublishToTrip(user, trip.id);

  const [events, travelers, allPeople] = await Promise.all([
    prisma.timelineEvent.findMany({
      where: { tripId: trip.id, ...(canEdit ? {} : { status: "PUBLISHED" }) },
      orderBy: [{ occurredAt: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        media: { where: canEdit ? {} : { status: "PUBLISHED" }, orderBy: { createdAt: "asc" } },
        author: { select: { name: true } },
        travelers: {
          include: { person: { select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } } } },
        },
      },
    }),
    prisma.tripTraveler.findMany({
      where: { tripId: trip.id },
      orderBy: { createdAt: "asc" },
      include: { person: { select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } } } },
    }),
    prisma.person.findMany({
      where: { isPublic: true },
      orderBy: { displayName: "asc" },
      select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } },
    }),
  ]);

  return (
    <TripTimeline
      trip={JSON.parse(JSON.stringify(trip))}
      events={JSON.parse(JSON.stringify(events))}
      travelers={JSON.parse(JSON.stringify(travelers))}
      allPeople={JSON.parse(JSON.stringify(allPeople))}
      canEdit={canEdit}
    />
  );
}
