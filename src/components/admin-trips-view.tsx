"use client";

import Link from "next/link";
import { useLocale } from "./locale-provider";
import { TripCreateForm } from "./trip-create-form";

type AdminTrip = {
  id: string;
  slug: string;
  title: string;
  isPublic: boolean;
  isArchived: boolean;
  startDate: string | null;
  _count: { media: number; members: number; entries: number };
};

export function AdminTripsView({ trips, admin }: { trips: AdminTrip[]; admin: boolean }) {
  const { t } = useLocale();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">{t("adm.chipAdmin")}</span>
          <h1 className="display mt-4 text-4xl text-ink-950">{t("admin.trips")}</h1>
        </div>
      </div>

      {admin && (
        <div className="mt-8">
          <TripCreateForm />
        </div>
      )}

      <div className="mt-10 space-y-3">
        {trips.map((trip) => (
          <div key={trip.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <Link href={`/admin/trips/${trip.id}`} className="display text-xl text-ink-950 hover:text-signal">
                {trip.title}
              </Link>
              <p className="font-mono text-[11px] text-ink-400">/{trip.slug}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                {trip._count.media} media · {trip._count.members} {t("adm.trips.members")}
              </span>
              <span className="status bg-ink-100 text-ink-600">
                {trip.isArchived ? t("adm.status.archived") : trip.isPublic ? t("adm.status.public") : t("adm.status.private")}
              </span>
              <Link href={`/admin/trips/${trip.id}`} className="link text-sm">
                {t("adm.trips.manage")}
              </Link>
            </div>
          </div>
        ))}
        {trips.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            {t("adm.trips.empty")}
          </div>
        )}
      </div>
    </div>
  );
}
