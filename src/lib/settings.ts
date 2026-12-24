import { prisma } from "./db";
import { isLocale, type Locale } from "./i18n";

export type SiteSettings = {
  locale: Locale;
  homepageHeadline: string | null;
  homepageSubheadline: string | null;
  featuredTripId: string | null;
};

const DEFAULTS: SiteSettings = {
  locale: "nl",
  homepageHeadline: null,
  homepageSubheadline: null,
  featuredTripId: null,
};

const KEY = "site";

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    if (!row) return DEFAULTS;
    const value = (row.value ?? {}) as Partial<Record<string, unknown>>;
    return {
      locale: isLocale(value.locale) ? value.locale : DEFAULTS.locale,
      homepageHeadline: typeof value.homepageHeadline === "string" ? value.homepageHeadline : null,
      homepageSubheadline: typeof value.homepageSubheadline === "string" ? value.homepageSubheadline : null,
      featuredTripId: typeof value.featuredTripId === "string" ? value.featuredTripId : null,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function saveSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const next: SiteSettings = { ...current, ...patch };
  await prisma.setting.upsert({
    where: { key: KEY },
    update: { value: next as never },
    create: { key: KEY, value: next as never },
  });
  return next;
}

export async function getLocale(): Promise<Locale> {
  const settings = await getSiteSettings();
  return settings.locale;
}
