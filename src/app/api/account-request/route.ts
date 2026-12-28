import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, handleError, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { notifyDiscord } from "@/lib/notifications";
import { accountRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`account-request:${clientIp(req) ?? "unknown"}`, 5, 60 * 60_000);
    if (!limit.ok) return jsonError("Te veel aanvragen. Probeer het later opnieuw.", 429);

    const parsed = accountRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const { name, email, reason, website } = parsed.data;

    // Honeypot: silently accept bot submissions without storing or notifying.
    if (website) return NextResponse.json({ ok: true });

    if (!rateLimit(`account-request-email:${email}`, 3, 60 * 60_000).ok) {
      return jsonError("Te veel aanvragen. Probeer het later opnieuw.", 429);
    }

    const existing = await prisma.accountRequest.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, status: "PENDING" },
      select: { id: true },
    });
    if (existing) return NextResponse.json({ ok: true });

    const request = await prisma.accountRequest.create({ data: { name, email, reason } });
    await audit("account.request.create", { entity: "AccountRequest", entityId: request.id });
    await notifyDiscord({
      title: "Nieuwe accountaanvraag",
      description: reason,
      url: "/admin/requests",
      color: 0xe9c46a,
      fields: [
        { name: "Naam", value: name, inline: true },
        { name: "E-mail", value: email, inline: true },
        { name: "Reden", value: reason },
      ],
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
