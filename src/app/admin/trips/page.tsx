import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { TripCreateForm } from "@/components/trip-create-form";

export const dynamic = "force-dynamic";

export default async function AdminTripsPage() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);

  const trips = await prisma.trip.findMany({
    where: admin ? {} : { members: { some: { userId: user!.id } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      isPublic: true,
      isArchived: true,
      startDate: true,
      _count: { select: { media: true, members: true, entries: true } },
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">Beheer</span>
          <h1 className="display mt-4 text-4xl text-ink-950">Reizen</h1>
        </div>
      </div>

      {admin && (
        <div className="mt-8">
          <TripCreateForm />
        </div>
      )}

      <div className="mt-10 space-y-3">
        {trips.map((t) => (
          <div key={t.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <Link href={`/admin/trips/${t.id}`} className="display text-xl text-ink-950 hover:text-signal">
                {t.title}
              </Link>
              <p className="font-mono text-[11px] text-ink-400">/{t.slug}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                {t._count.media} media · {t._count.members} leden
              </span>
              <span className="status bg-ink-100 text-ink-600">
                {t.isArchived ? "gearchiveerd" : t.isPublic ? "publiek" : "privé"}
              </span>
              <Link href={`/admin/trips/${t.id}`} className="link text-sm">
                Beheren →
              </Link>
            </div>
          </div>
        ))}
        {trips.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            Nog geen reizen.
          </div>
        )}
      </div>
    </div>
  );
}
