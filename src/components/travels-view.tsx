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

export function TravelsView({ trips }: { trips: TripCard[] }) {
  const { t, locale } = useLocale();

  return (
    <div className="shell py-14">
      <h1 className="display text-5xl text-ink-950">{t("travels.title")}</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">{t("travels.subtitle")}</p>

      {trips.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed rule px-6 py-20 text-center">
          <p className="display text-2xl text-ink-700">{t("travels.empty.title")}</p>
          <p className="mt-2 text-sm text-ink-500">{t("travels.empty.body")}</p>
        </div>
      ) : (
        <div className={`mt-12 grid gap-6 sm:grid-cols-2 ${trips.length >= 3 ? "lg:grid-cols-3" : ""}`}>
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
                  <h2 className="display mt-2 text-2xl leading-tight text-ink-950 group-hover:text-signal">
                    {trip.title}
                  </h2>
                  {trip.summary && <p className="mt-2 text-sm leading-relaxed text-ink-500">{trip.summary}</p>}
                  {trip.author && (
                    <p className="mt-3 text-xs text-ink-400">
                      {t("home.by")} {trip.author.name}
                    </p>
                  )}
                </div>
                <div className="mt-6 flex items-center gap-4 font-mono text-[11px] uppercase tracking-wider text-ink-400">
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
    </div>
  );
}
