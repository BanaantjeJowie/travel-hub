import { prisma } from "./db";

export type RevisionSnapshot = Record<string, unknown>;

export async function createRevision(
  entityType: "media" | "journal",
  entityId: string,
  authorId: string,
  snapshot: RevisionSnapshot,
): Promise<void> {
  await prisma.revision.create({
    data: {
      entityType,
      entityId,
      authorId,
      snapshot: snapshot as never,
      status: "PENDING",
    },
  });
}

export async function applyRevision(revisionId: string, decision: "approve" | "reject", note?: string) {
  const revision = await prisma.revision.findUnique({ where: { id: revisionId } });
  if (!revision) throw new Error("Revisie niet gevonden");
  if (revision.status !== "PENDING") throw new Error("Revisie is al beoordeeld");

  if (decision === "reject") {
    return prisma.revision.update({
      where: { id: revisionId },
      data: { status: "REJECTED", reviewNote: note ?? null, reviewedAt: new Date() },
    });
  }

  const snapshot = revision.snapshot as Record<string, unknown>;

  if (revision.entityType === "media") {
    await prisma.media.update({
      where: { id: revision.entityId },
      data: {
        ...(snapshot.title !== undefined ? { title: snapshot.title as string | null } : {}),
        ...(snapshot.description !== undefined ? { description: snapshot.description as string | null } : {}),
        ...(snapshot.credit !== undefined ? { credit: snapshot.credit as string | null } : {}),
        ...(snapshot.takenAt !== undefined ? { takenAt: snapshot.takenAt ? new Date(snapshot.takenAt as string) : null } : {}),
        ...(snapshot.latitude !== undefined ? { latitude: snapshot.latitude as number | null } : {}),
        ...(snapshot.longitude !== undefined ? { longitude: snapshot.longitude as number | null } : {}),
        ...(snapshot.dayId !== undefined ? { dayId: snapshot.dayId as string | null } : {}),
        ...(snapshot.tripLocationId !== undefined ? { tripLocationId: snapshot.tripLocationId as string | null } : {}),
        ...(snapshot.personId !== undefined ? { personId: snapshot.personId as string | null } : {}),
      },
    });
  } else if (revision.entityType === "journal") {
    await prisma.journalEntry.update({
      where: { id: revision.entityId },
      data: {
        ...(snapshot.title !== undefined ? { title: snapshot.title as string } : {}),
        ...(snapshot.slug !== undefined ? { slug: snapshot.slug as string } : {}),
        ...(snapshot.body !== undefined ? { body: snapshot.body as string } : {}),
        ...(snapshot.dayId !== undefined ? { dayId: snapshot.dayId as string | null } : {}),
        ...(snapshot.tripLocationId !== undefined ? { tripLocationId: snapshot.tripLocationId as string | null } : {}),
      },
    });
  }

  return prisma.revision.update({
    where: { id: revisionId },
    data: { status: "PUBLISHED", reviewNote: note ?? null, reviewedAt: new Date() },
  });
}
