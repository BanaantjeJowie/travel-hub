import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/settings";
import { formatDate, translate } from "@/lib/i18n";
import { PersonAvatar } from "@/components/person-avatar";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const person = await prisma.person.findUnique({ where: { slug }, select: { displayName: true, bio: true } });
  if (!person) return { title: "Travel Hub" };
  return {
    title: `${person.displayName} · Travel Hub`,
    description: person.bio ?? undefined,
  };
}

export default async function PersonDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const person = await prisma.person.findUnique({
    where: { slug },
    include: {
      user: { select: { id: true, avatarKey: true } },
      travelerTrips: {
        include: { trip: { select: { id: true, slug: true, title: true, isPublic: true, isArchived: true } } },
      },
    },
  });

  if (!person || !person.isPublic) notFound();

  const publicTrips = person.travelerTrips.filter((m) => m.trip.isPublic && !m.trip.isArchived);

  const moments = await prisma.timelineEvent.findMany({
    where: {
      status: "PUBLISHED",
      trip: { isPublic: true, isArchived: false },
      OR: [
        { travelers: { some: { personId: person.id } } },
        ...(person.userId ? [{ authorId: person.userId }] : []),
      ],
    },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    select: { id: true, title: true, occurredAt: true, trip: { select: { slug: true, title: true } } },
  });

  return (
    <div className="shell py-14">
      <Link href="/people" className="link text-sm">
        ← {translate(locale, "people.title")}
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_0.6fr]">
        <div>
          <div className="flex items-center gap-4">
            <PersonAvatar person={person} className="h-14 w-14" />
            <h1 className="display text-5xl text-ink-950">{person.displayName}</h1>
          </div>
          {person.bio && <p className="mt-5 max-w-prose text-lg leading-relaxed text-ink-600">{person.bio}</p>}
        </div>

        <aside className="card p-6">
          <h2 className="display text-2xl text-ink-950">{translate(locale, "people.history")}</h2>
          {publicTrips.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">{translate(locale, "people.noTrips")}</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink-950/10">
              {publicTrips.map((m) => (
                <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                  <Link href={`/travels/${m.trip.slug}`} className="display text-xl text-ink-950 hover:text-signal">
                    {m.trip.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {moments.length > 0 && (
        <section className="mt-12 max-w-3xl">
          <h2 className="display text-2xl text-ink-950">{translate(locale, "people.moments")}</h2>
          <ul className="mt-4 divide-y divide-ink-950/10">
            {moments.map((m) => (
              <li key={m.id} className="py-4">
                <Link href={`/travels/${m.trip.slug}#event-${m.id}`} className="group block">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                    {m.occurredAt ? formatDate(m.occurredAt, locale) : "—"} · {m.trip.title}
                  </p>
                  <p className="mt-1 text-base text-ink-900 group-hover:text-signal">{m.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
