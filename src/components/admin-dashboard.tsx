"use client";

import Link from "next/link";
import type { DictKey } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

type DashboardTrip = {
  id: string;
  slug: string;
  title: string;
  isPublic: boolean;
  isArchived: boolean;
  _count: { media: number; members: number };
};

export function AdminDashboard({
  stats,
  trips,
}: {
  stats: { labelKey: DictKey; value: number }[];
  trips: DashboardTrip[];
}) {
  const { t } = useLocale();
  return (
    <div>
      <span className="chip">{t("adm.chipArea")}</span>
      <h1 className="display mt-4 text-4xl text-ink-950">{t("admin.overview")}</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.labelKey} className="card p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">{t(s.labelKey)}</p>
            <p className="display mt-2 text-3xl text-ink-950">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-end justify-between">
        <h2 className="display text-2xl text-ink-950">{t("adm.dash.recent")}</h2>
        <Link href="/admin/trips" className="link text-sm">
          {t("adm.dash.allTrips")}
        </Link>
      </div>

      {trips.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed rule px-6 py-12 text-center">
          <p className="text-sm text-ink-500">{t("adm.dash.empty")}</p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {trips.map((trip) => (
            <div key={trip.id} className="card flex items-center justify-between gap-4 p-5">
              <div>
                <Link href={`/admin/trips/${trip.id}`} className="display text-xl text-ink-950 hover:text-signal">
                  {trip.title}
                </Link>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {trip._count.media} media · {trip._count.members} {t("adm.trips.members")}
                </p>
              </div>
              <span className="status bg-ink-100 text-ink-600">
                {trip.isArchived ? t("adm.status.archived") : trip.isPublic ? t("adm.status.public") : t("adm.status.private")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
