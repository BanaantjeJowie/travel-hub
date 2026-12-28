import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { getLocale } from "@/lib/settings";
import { translate } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="flex justify-center">
          <LogoMark size={36} />
        </div>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-500">404</p>
        <h1 className="display mt-2 text-3xl text-ink-950">{translate(locale, "notFound.title")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">{translate(locale, "notFound.body")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/travels" className="btn-primary text-sm">{translate(locale, "notFound.trips")}</Link>
          <Link href="/people" className="btn-ghost text-sm">{translate(locale, "notFound.people")}</Link>
        </div>
      </div>
    </div>
  );
}
