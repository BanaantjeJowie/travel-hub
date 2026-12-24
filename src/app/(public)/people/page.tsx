import Link from "next/link";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/settings";
import { translate } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata = { title: "Personen" };

export default async function PeoplePage() {
  const locale = await getLocale();
  const people = await prisma.person.findMany({
    where: { isPublic: true },
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      slug: true,
      displayName: true,
      bio: true,
      avatarKey: true,
      _count: { select: { travelerTrips: true } },
    },
  });

  return (
    <div className="shell py-14">
      <span className="chip">{translate(locale, "people.eyebrow")}</span>
      <h1 className="display mt-4 text-5xl text-ink-950">{translate(locale, "people.title")}</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
        {translate(locale, "people.subtitle")}
      </p>

      {people.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed rule px-6 py-20 text-center">
          <p className="display text-2xl text-ink-700">{translate(locale, "people.empty.title")}</p>
          <p className="mt-2 text-sm text-ink-500">{translate(locale, "people.empty.body")}</p>
        </div>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((p) => (
            <Link key={p.id} href={`/people/${p.slug}`} className="card card-hover group p-6">
              <div className="flex items-center gap-3">
                {p.avatarKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/people/${p.id}/avatar/file`}
                    alt={p.displayName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-signal/15 text-sm font-semibold text-signal">
                    {p.displayName.slice(0, 1)}
                  </span>
                )}
                <p className="display text-2xl text-ink-950 group-hover:text-signal">{p.displayName}</p>
              </div>
              {p.bio && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-500">{p.bio}</p>}
              <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                {p._count.travelerTrips} {p._count.travelerTrips === 1 ? translate(locale, "people.trip") : translate(locale, "people.trips")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
