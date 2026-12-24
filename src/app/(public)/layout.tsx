import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LocaleProvider } from "@/components/locale-provider";
import { getSessionUser } from "@/lib/rbac";
import { getLocale } from "@/lib/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [user, locale] = await Promise.all([getSessionUser(), getLocale()]);

  return (
    <LocaleProvider defaultLocale={locale}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader user={user ? { id: user.id, name: user.name, avatarKey: user.avatarKey } : null} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </LocaleProvider>
  );
}
