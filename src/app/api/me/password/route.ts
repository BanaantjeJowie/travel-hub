import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/rbac";
import { passwordChangeSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    const limit = rateLimit(`password:${user.id}`, 10, 15 * 60_000);
    if (!limit.ok) return jsonError("Te veel pogingen. Probeer het later opnieuw.", 429);

    const body = await req.json().catch(() => null);
    const parsed = passwordChangeSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const { currentPassword, newPassword } = parsed.data;

    const record = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
    if (!record) return jsonError("Niet gevonden", 404);

    const ok = await bcrypt.compare(currentPassword, record.passwordHash);
    if (!ok) return jsonError("Huidig wachtwoord is onjuist", 400);
    if (currentPassword === newPassword) return jsonError("Kies een nieuw wachtwoord dat verschilt van je huidige", 400);

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    await audit("user.password.change", { userId: user.id, entity: "User", entityId: user.id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
