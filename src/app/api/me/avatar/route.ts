import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { writeFile, newKey, removeFile } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { isImageBuffer } from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!rateLimit(`upload:${user.id}`, 100, 10 * 60_000).ok) {
      return jsonError("Te veel uploads. Probeer het later opnieuw.", 429);
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("Geen bestand ontvangen");
    if (!file.type.startsWith("image/")) return jsonError("Alleen afbeeldingen zijn toegestaan");
    if (file.size > 10 * 1024 * 1024) return jsonError("Afbeelding is te groot (max 10 MB)");

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isImageBuffer(buffer)) return jsonError("Bestandsinhoud is geen geldige afbeelding");
    const key = newKey("avatars", "webp");
    const avatar = await sharp(buffer)
      .rotate()
      .resize({ width: 512, height: 512, fit: "cover", position: "attention" })
      .webp({ quality: 84 })
      .toBuffer();
    await writeFile(key, avatar);

    const current = await prisma.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
    if (current?.avatarKey) await removeFile(current.avatarKey);

    await prisma.user.update({ where: { id: user.id }, data: { avatarKey: key } });
    await audit("user.avatar", { userId: user.id, entity: "User", entityId: user.id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    const current = await prisma.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
    if (current?.avatarKey) await removeFile(current.avatarKey);
    await prisma.user.update({ where: { id: user.id }, data: { avatarKey: null } });
    await audit("user.avatar.remove", { userId: user.id, entity: "User", entityId: user.id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
