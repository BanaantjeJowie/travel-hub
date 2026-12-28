import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, handleError, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { notifyDiscord } from "@/lib/notifications";
import { accountRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const locale = body?.locale === "en" ? "en" : "nl";
    const msg = (nl: string, en: string) => (locale === "en" ? en : nl);
    const limit = rateLimit(`account-request:${clientIp(req) ?? "unknown"}`, 5, 60 * 60_000);
    if (!limit.ok) return jsonError(msg("Te veel aanvragen. Probeer het later opnieuw.", "Too many requests. Please try again later."), 429);

    const parsed = accountRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.[0];
      if (field === "name") return jsonError(msg("Naam is te kort.", "Name is too short."));
      if (field === "email") return jsonError(msg("Ongeldig e-mailadres.", "Invalid email address."));
      if (field === "reason") return jsonError(msg("Geef wat meer uitleg (minstens 10 tekens).", "Please explain a bit more (at least 10 characters)."));
      return jsonError(msg("Ongeldige invoer.", "Invalid input."));
    }
    const { name, email, reason, website } = parsed.data;

    // Honeypot: silently accept bot submissions without storing or notifying.
    if (website) return NextResponse.json({ ok: true });

    if (!rateLimit(`account-request-email:${email}`, 3, 60 * 60_000).ok) {
      return jsonError(msg("Te veel aanvragen. Probeer het later opnieuw.", "Too many requests. Please try again later."), 429);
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
