import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);

  const [tripCount, pendingMedia, pendingEntries, pendingEvents, personCount, userCount] = await Promise.all([
    prisma.trip.count({ where: admin ? {} : { members: { some: { userId: user!.id } } } }),
    prisma.media.count({ where: { status: "PENDING" } }),
    prisma.journalEntry.count({ where: { status: "PENDING" } }),
    prisma.timelineEvent.count({ where: { status: "PENDING" } }),
    prisma.person.count(),
    prisma.user.count(),
  ]);

  const trips = await prisma.trip.findMany({
    where: admin ? {} : { members: { some: { userId: user!.id } } },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, slug: true, title: true, isPublic: true, isArchived: true, _count: { select: { media: true, members: true } } },
  });

  const stats = [
    { label: "Reizen", value: tripCount },
    { label: "Te beoordelen", value: pendingMedia + pendingEntries + pendingEvents },
    { label: "Personen", value: personCount },
    ...(admin ? [{ label: "Gebruikers", value: userCount }] : []),
  ];

  return (
    <div>
      <span className="chip">Beheeromgeving</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Overzicht</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">{s.label}</p>
            <p className="display mt-2 text-3xl text-ink-950">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-end justify-between">
        <h2 className="display text-2xl text-ink-950">Recente reizen</h2>
        <Link href="/admin/trips" className="link text-sm">
          Alle reizen
        </Link>
      </div>

      {trips.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed rule px-6 py-12 text-center">
          <p className="text-sm text-ink-500">Nog geen reizen. Maak de eerste reis aan.</p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {trips.map((t) => (
            <div key={t.id} className="card flex items-center justify-between gap-4 p-5">
              <div>
                <Link href={`/admin/trips/${t.id}`} className="display text-xl text-ink-950 hover:text-signal">
                  {t.title}
                </Link>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {t._count.media} media · {t._count.members} leden
                </p>
              </div>
              <span className="status bg-ink-100 text-ink-600">
                {t.isArchived ? "gearchiveerd" : t.isPublic ? "publiek" : "privé"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
