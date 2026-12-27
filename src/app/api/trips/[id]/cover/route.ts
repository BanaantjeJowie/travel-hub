import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { writeFile, newKey, removeFile } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { isImageBuffer } from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);
    if (!rateLimit(`upload:${user!.id}`, 100, 10 * 60_000).ok) {
      return jsonError("Te veel uploads. Probeer het later opnieuw.", 429);
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("Geen bestand ontvangen");
    if (!file.type.startsWith("image/")) return jsonError("Alleen afbeeldingen zijn toegestaan");
    if (file.size > 20 * 1024 * 1024) return jsonError("Afbeelding is te groot (max 20 MB)");

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isImageBuffer(buffer)) return jsonError("Bestandsinhoud is geen geldige afbeelding");
    const key = newKey("covers", "webp");
    const cover = await sharp(buffer)
      .rotate()
      .resize({ width: 2400, height: 1350, fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();
    await writeFile(key, cover);

    const trip = await prisma.trip.findUnique({ where: { id }, select: { coverKey: true } });
    if (trip?.coverKey) await removeFile(trip.coverKey);

    const updated = await prisma.trip.update({ where: { id }, data: { coverKey: key } });
    await audit("trip.cover", { userId: user!.id, entity: "Trip", entityId: id });
    return NextResponse.json({ trip: updated });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const trip = await prisma.trip.findUnique({ where: { id }, select: { coverKey: true } });
    if (trip?.coverKey) await removeFile(trip.coverKey);
    const updated = await prisma.trip.update({ where: { id }, data: { coverKey: null } });
    await audit("trip.cover.remove", { userId: user!.id, entity: "Trip", entityId: id });
    return NextResponse.json({ trip: updated });
  } catch (err) {
    return handleError(err);
  }
}
