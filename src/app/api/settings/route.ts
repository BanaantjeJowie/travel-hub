import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, isHubOwner } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { getSiteSettings, saveSiteSettings } from "@/lib/settings";

const schema = z.object({
  locale: z.enum(["nl", "en"]).optional(),
  homepageHeadline: z.string().max(200).nullable().optional(),
  homepageSubheadline: z.string().max(600).nullable().optional(),
  featuredTripId: z.string().nullable().optional(),
});

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubOwner(user)) return jsonError("Alleen de hub owner kan de site-instellingen wijzigen", 403);

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const settings = await saveSiteSettings(parsed.data);
    await audit("site.settings.update", { userId: user.id, entity: "Setting", entityId: "site", detail: parsed.data });
    return NextResponse.json({ settings });
  } catch (err) {
    return handleError(err);
  }
}
