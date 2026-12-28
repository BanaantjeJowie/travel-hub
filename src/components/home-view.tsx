"use client";

import Link from "next/link";
import { useLocale } from "./locale-provider";
import { formatMonthYear } from "@/lib/i18n";

type TripCard = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  coverKey: string | null;
  startDate: string | null;
  countries: string[];
  author: { id: string; name: string } | null;
  _count: { media: number; entries: number };
};

export function HomeView({
  featured,
  trips,
  headline,
  subheadline,
}: {
  featured: TripCard | null;
  trips: TripCard[];
  headline: string | null;
  subheadline: string | null;
}) {
  const { t, locale } = useLocale();
  const title = headline?.trim() || t("home.title");
  const subtitle = subheadline?.trim() || t("home.subtitle");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b rule">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-moss/10 blur-3xl" />
        <div className="shell relative grid gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="flex flex-col justify-center">
            <h1 className="display max-w-2xl text-[clamp(2.6rem,6vw,4.6rem)] leading-[1.02] text-ink-950">
              {title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-600">{subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/travels" className="btn-primary">
                {t("home.cta.travels")}
              </Link>
              <Link href="/people" className="btn-ghost">
                {t("home.cta.people")}
              </Link>
            </div>
          </div>

          {featured && (
            <Link
              href={`/travels/${featured.slug}`}
              className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl border border-ink-950/10 bg-ink-900 p-8 text-white"
            >
              {featured.coverKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/trips/${featured.id}/cover/file`}
                  alt={featured.title}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#1e293b] to-[#0f172a]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="relative">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-white/90 backdrop-blur-sm">
                  {t("home.featured")}
                </span>
                <h2 className="display mt-3 text-3xl leading-tight text-white">{featured.title}</h2>
                {featured.summary && <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85">{featured.summary}</p>}
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white">
                  {t("home.openTrip")}{" "}
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Trips */}
      <section className="shell py-16">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h2 className="display text-3xl text-ink-950">{t("home.recent")}</h2>
          </div>
          <Link href="/travels" className="link text-sm">
            {t("home.allTrips")}
          </Link>
        </div>

        {trips.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed rule px-6 py-16 text-center">
            <p className="display text-xl text-ink-700">{t("home.empty.title")}</p>
            <p className="mt-2 text-sm text-ink-500">{t("home.empty.body")}</p>
          </div>
        ) : (
          <div className={`mt-10 grid gap-6 sm:grid-cols-2 ${trips.length >= 3 ? "lg:grid-cols-3" : ""}`}>
            {trips.map((trip) => (
              <Link key={trip.id} href={`/travels/${trip.slug}`} className="card card-hover group flex flex-col overflow-hidden">
                <div className="relative aspect-[16/10] overflow-hidden bg-ink-100">
                  {trip.coverKey ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/trips/${trip.id}/cover/file`}
                      alt={trip.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1e293b] to-[#0f172a]">
                      <span className="display text-3xl text-white/80">{trip.title.slice(0, 1)}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                      {trip.startDate ? formatMonthYear(trip.startDate, locale) : t("travels.dateTbd")}
                      {trip.countries.length > 0 ? ` · ${trip.countries.join(", ")}` : ""}
                    </p>
                    <h3 className="display mt-3 text-2xl leading-tight text-ink-950 group-hover:text-signal">
                      {trip.title}
                    </h3>
                    {trip.summary && <p className="mt-3 text-sm leading-relaxed text-ink-500">{trip.summary}</p>}
                    {trip.author && (
                      <p className="mt-3 text-xs text-ink-400">
                        {t("home.by")} {trip.author.name}
                      </p>
                    )}
                  </div>
                  <div className="mt-8 flex items-center gap-4 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                    <span>
                      {trip._count.media} {t("home.media")}
                    </span>
                    {trip._count.entries > 0 && (
                      <span>
                        {trip._count.entries} {t("home.entries")}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="border-t rule">
        <div className="shell flex flex-col items-start justify-between gap-6 py-14 sm:flex-row sm:items-center">
          <div>
            <h2 className="display text-3xl text-ink-950">{t("home.cta.title")}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500">{t("home.cta.body")}</p>
          </div>
          <Link href="/request-account" className="btn-primary shrink-0">
            {t("home.cta.button")}
          </Link>
        </div>
      </section>
    </>
  );
}
