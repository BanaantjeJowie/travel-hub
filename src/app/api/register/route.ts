import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { registerSchema } from "@/lib/validation";
import { handleError, jsonError, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { notifyDiscord } from "@/lib/notifications";

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`register:${clientIp(req) ?? "unknown"}`, 10, 10 * 60_000);
    if (!limit.ok) return jsonError("Te veel pogingen. Probeer het later opnieuw.", 429);
    const parsed = registerSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const { token, name, password } = parsed.data;

    const invite = await prisma.invitation.findUnique({ where: { token } });
    if (!invite || invite.status !== "PENDING") return jsonError("Uitnodiging is ongeldig of al gebruikt", 400);
    if (invite.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { id: invite.id }, data: { status: "EXPIRED" } });
      return jsonError("Uitnodiging is verlopen", 400);
    }

    const existing = await prisma.user.findUnique({ where: { email: invite.email } });
    if (existing) return jsonError("Er bestaat al een account voor dit e-mailadres", 400);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email: invite.email, name, passwordHash, globalRole: "USER" },
    });

    await prisma.invitation.update({
      where: { id: invite.id },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });

    if (invite.tripId) {
      await prisma.tripMember.upsert({
        where: { tripId_userId: { tripId: invite.tripId, userId: user.id } },
        update: { role: invite.role },
        create: { tripId: invite.tripId, userId: user.id, role: invite.role },
      });
    }

    await audit("user.register", { userId: user.id, entity: "User", entityId: user.id, detail: { inviteId: invite.id } });
    await notifyDiscord({
      title: "Nieuw account geregistreerd",
      description: user.name,
      url: "/admin/users",
      fields: [{ name: "E-mail", value: user.email, inline: true }],
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
