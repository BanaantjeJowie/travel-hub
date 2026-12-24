import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/settings";
import { translate } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PersonDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const person = await prisma.person.findUnique({
    where: { slug },
    include: {
      travelerTrips: {
        include: { trip: { select: { id: true, slug: true, title: true, isPublic: true, isArchived: true } } },
      },
    },
  });

  if (!person || !person.isPublic) notFound();

  const publicTrips = person.travelerTrips.filter((m) => m.trip.isPublic && !m.trip.isArchived);

  return (
    <div className="shell py-14">
      <Link href="/people" className="link text-sm">
        ← {translate(locale, "people.title")}
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_0.6fr]">
        <div>
          <div className="flex items-center gap-4">
            {person.avatarKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/people/${person.id}/avatar/file`}
                alt={person.displayName}
                className="h-14 w-14 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-signal/15 text-xl font-semibold text-signal">
                {person.displayName.slice(0, 1)}
              </span>
            )}
            <h1 className="display text-5xl text-ink-950">{person.displayName}</h1>
          </div>
          {person.bio && <p className="mt-5 max-w-prose text-lg leading-relaxed text-ink-600">{person.bio}</p>}
        </div>

        <aside className="card p-6">
          <h2 className="display text-2xl text-ink-950">{translate(locale, "people.history")}</h2>
          {publicTrips.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">{translate(locale, "people.noTrips")}</p>
          ) : (
            <ul className="mt-4 divide-y rule">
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
    </div>
  );
}
