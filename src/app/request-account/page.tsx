import Link from "next/link";
import { getLocale } from "@/lib/settings";
import { LocaleProvider } from "@/components/locale-provider";
import { LocaleToggle } from "@/components/locale-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoMark } from "@/components/logo-mark";
import { AccountRequestForm } from "@/components/account-request-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account aanvragen" };

export default async function RequestAccountPage() {
  const locale = await getLocale();
  return (
    <LocaleProvider defaultLocale={locale}>
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-16">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-moss/10 blur-3xl" />
        <div className="absolute right-4 top-4 flex items-center gap-1.5">
          <LocaleToggle />
          <ThemeToggle />
        </div>
        <div className="relative w-full max-w-sm">
          <Link href="/" className="mb-6 flex items-center gap-2.5">
            <LogoMark size={32} />
            <span className="display text-2xl text-ink-950">Travel Hub</span>
          </Link>
          <AccountRequestForm />
        </div>
      </div>
    </LocaleProvider>
  );
}
