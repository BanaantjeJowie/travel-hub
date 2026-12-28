import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/settings";
import { formatDate, translate } from "@/lib/i18n";
import { PrintButton } from "@/components/print-button";
import { LocaleProvider } from "@/components/locale-provider";

export const dynamic = "force-dynamic";

export default async function TripPrintPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const trip = await prisma.trip.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      intro: true,
      info: true,
      startDate: true,
      endDate: true,
      countries: true,
      cities: true,
      isPublic: true,
      isArchived: true,
      author: { select: { name: true } },
      events: {
        where: { status: "PUBLISHED" },
        orderBy: [{ occurredAt: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          body: true,
          occurredAt: true,
          locationName: true,
          media: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "asc" }, select: { id: true, kind: true } },
        },
      },
    },
  });
  if (!trip || !trip.isPublic || trip.isArchived) notFound();

  return (
    <LocaleProvider defaultLocale={locale}>
      <div className="mx-auto max-w-3xl px-6 py-10 print:max-w-none print:px-0 print:py-0">
        <PrintButton />
        <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400 print:text-black">
          <Link href={`/travels/${trip.slug}`} className="hover:text-signal print:no-underline">
            ← {trip.title}
          </Link>
        </p>
        <h1 className="display mt-3 text-4xl text-ink-950 print:text-black">{trip.title}</h1>
        <p className="mt-2 text-sm text-ink-500 print:text-black">
          {trip.startDate ? formatDate(trip.startDate, locale) : ""}
          {trip.endDate ? ` – ${formatDate(trip.endDate, locale)}` : ""}
          {trip.author ? ` · ${trip.author.name}` : ""}
          {trip.countries.length > 0 ? ` · ${trip.countries.join(", ")}` : ""}
          {trip.cities.length > 0
            ? ` · ${trip.cities.length} ${trip.cities.length === 1 ? translate(locale, "trip.stats.cities") : translate(locale, "trip.stats.cities")}`
            : ""}
        </p>
        {trip.summary && <p className="mt-4 text-base leading-relaxed text-ink-700 print:text-black">{trip.summary}</p>}
        {trip.intro && <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600 print:text-black">{trip.intro}</div>}
        {trip.info && (
          <div className="mt-4 rounded-xl border rule p-4 text-sm leading-relaxed text-ink-600 print:text-black">
            <p className="mb-1 font-medium text-ink-800 print:text-black">{translate(locale, "trip.infoLabel")}</p>
            <div className="whitespace-pre-line">{trip.info}</div>
          </div>
        )}

        <div className="mt-10 space-y-10">
          {trip.events.map((ev) => (
            <article key={ev.id} className="break-inside-avoid border-t rule pt-6">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400 print:text-black">
                {ev.occurredAt ? formatDate(ev.occurredAt, locale) : "—"}
                {ev.locationName ? ` · ${ev.locationName}` : ""}
              </p>
              <h2 className="display mt-1 text-2xl text-ink-950 print:text-black">{ev.title}</h2>
              {ev.body && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700 print:text-black">{ev.body}</p>}
              {ev.media.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 print:grid-cols-2">
                  {ev.media.map((m) => (
                    <figure key={m.id} className="overflow-hidden rounded-lg border rule break-inside-avoid">
                      {m.kind === "VIDEO" ? (
                        <div className="flex h-40 items-center justify-center bg-ink-100 text-xs text-ink-500">▶ video</div>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/media/${m.id}/file?v=web`} alt="" className="h-48 w-full object-cover print:h-40" />
                      )}
                    </figure>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </LocaleProvider>
  );
}
