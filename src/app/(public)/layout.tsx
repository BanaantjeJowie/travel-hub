import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LocaleProvider } from "@/components/locale-provider";
import { getSessionUser } from "@/lib/rbac";
import { getLocale } from "@/lib/settings";
import { translate } from "@/lib/i18n";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [user, locale] = await Promise.all([getSessionUser(), getLocale()]);

  return (
    <LocaleProvider defaultLocale={locale}>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="absolute left-4 top-4 z-50 -translate-y-24 rounded bg-surface px-4 py-2 text-sm text-ink-950 shadow-lift transition-transform focus:translate-y-0"
        >
          {translate(locale, "nav.skip")}
        </a>
        <SiteHeader user={user ? { id: user.id, name: user.name, avatarKey: user.avatarKey } : null} />
        <main id="main-content" className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </LocaleProvider>
  );
}
