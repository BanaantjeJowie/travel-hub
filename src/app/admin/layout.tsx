import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { redirect } from "next/navigation";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { AdminNav } from "@/components/admin-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/avatar";
import { LocaleProvider } from "@/components/locale-provider";
import { LocaleToggle } from "@/components/locale-toggle";
import { getLocale } from "@/lib/settings";
import { translate } from "@/lib/i18n";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const locale = await getLocale();

  return (
    <LocaleProvider defaultLocale={locale}>
      <div className="min-h-screen bg-paper">
        <header className="sticky top-0 z-40 border-b rule bg-surface/85 backdrop-blur-md">
          <div className="shell flex h-16 items-center justify-between gap-3">
            <Link href="/admin" className="flex shrink-0 items-center gap-2.5">
              <LogoMark size={32} />
              <span className="display text-lg text-ink-950 sm:text-xl">
                Travel Hub <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-400">{translate(locale, "adm.badge")}</span>
              </span>
            </Link>
            <div className="flex items-center gap-2 text-sm sm:gap-3">
              <Link href="/" className="link hidden sm:inline">
                {translate(locale, "admin.publicSite")}
              </Link>
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-ink-950/[0.05]"
                title={translate(locale, "nav.account")}
              >
                <Avatar userId={user.id} name={user.name} hasAvatar={!!user.avatarKey} size={28} />
                <span className="hidden text-ink-600 md:inline">{user.name}</span>
              </Link>
              <LocaleToggle className="hidden sm:inline-flex" />
              <ThemeToggle />
              <form action="/api/auth/signout" method="post">
                <button type="submit" className="btn-ghost px-3 py-1.5 text-xs">
                  {translate(locale, "admin.logout")}
                </button>
              </form>
            </div>
          </div>
        </header>

        <div className="shell grid gap-8 py-8 lg:grid-cols-[210px_1fr]">
          <AdminNav isHubAdmin={isHubAdmin(user)} />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </LocaleProvider>
  );
}
