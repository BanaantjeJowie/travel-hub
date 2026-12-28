import { NextResponse } from "next/server";
import { getSessionUser, isHubOwner } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { getNotificationSettings, isValidWebhookUrl, notifyDiscord, saveNotificationSettings } from "@/lib/notifications";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Niet ingelogd", 401);
  if (!isHubOwner(user)) return jsonError("Geen toegang", 403);
  const { webhookUrl } = await getNotificationSettings();
  return NextResponse.json({ configured: !!webhookUrl });
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubOwner(user)) return jsonError("Geen toegang", 403);

    const body = (await req.json().catch(() => null)) as { webhookUrl?: string | null; clear?: boolean } | null;
    if (!body) return jsonError("Ongeldige invoer");

    if (body.clear) {
      await saveNotificationSettings({ webhookUrl: null });
      await audit("notifications.webhook.clear", { userId: user.id, entity: "Setting", entityId: "notifications" });
      return NextResponse.json({ configured: false });
    }

    const value = typeof body.webhookUrl === "string" ? body.webhookUrl.trim() : "";
    if (!value) return jsonError("Vul een webhook-URL in");
    if (value.length > 500 || !isValidWebhookUrl(value)) return jsonError("Ongeldige Discord webhook-URL");

    await saveNotificationSettings({ webhookUrl: value });
    await audit("notifications.webhook.update", { userId: user.id, entity: "Setting", entityId: "notifications" });
    return NextResponse.json({ configured: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubOwner(user)) return jsonError("Geen toegang", 403);
    const { webhookUrl } = await getNotificationSettings();
    if (!webhookUrl) return jsonError("Er is nog geen webhook ingesteld", 400);
    await notifyDiscord({
      title: "Testmelding",
      description: "Discord-notificaties voor Travel Hub werken.",
      url: "/admin",
      color: 0x2a9d8f,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
