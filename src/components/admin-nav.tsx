"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./locale-provider";
import type { DictKey } from "@/lib/i18n";

const items: { href: string; key: DictKey }[] = [
  { href: "/admin", key: "admin.overview" },
  { href: "/admin/trips", key: "admin.trips" },
  { href: "/admin/review", key: "admin.review" },
  { href: "/admin/people", key: "admin.people" },
  { href: "/admin/locations", key: "admin.locations" },
];

const hubItems: { href: string; key: DictKey }[] = [
  { href: "/admin/users", key: "admin.users" },
  { href: "/admin/invites", key: "admin.invites" },
  { href: "/admin/requests", key: "admin.requests" },
  { href: "/admin/audit", key: "admin.audit" },
  { href: "/admin/site", key: "admin.site" },
];

export function AdminNav({ isHubAdmin }: { isHubAdmin: boolean }) {
  const pathname = usePathname();
  const { t } = useLocale();

  const render = (list: { href: string; key: DictKey }[]) =>
    list.map((item) => {
      const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
            active ? "bg-signal text-[rgb(var(--c-on-signal))]" : "text-ink-600 hover:bg-ink-950/[0.05] hover:text-ink-950"
          }`}
        >
          {t(item.key)}
        </Link>
      );
    });

  return (
    <nav className="flex flex-row flex-wrap gap-1 lg:flex-col" aria-label={t("adm.navLabel")}>
      {render(items)}
      {isHubAdmin && (
        <>
          <p className="mt-4 hidden px-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-400 lg:block">
            {t("admin.hub")}
          </p>
          {render(hubItems)}
        </>
      )}
    </nav>
  );
}
