import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canViewTrip } from "@/lib/rbac";
import { readFile } from "@/lib/storage";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { searchParams } = new URL(req.url);
  const variant = searchParams.get("v") ?? "web";

  const media = await prisma.media.findUnique({ where: { id }, include: { trip: { select: { isPublic: true, isArchived: true } } } });
  if (!media) return new NextResponse("Niet gevonden", { status: 404 });

  const tripIsPublic = media.trip.isPublic && !media.trip.isArchived;
  const isPublicMedia = media.status === "PUBLISHED" && tripIsPublic;
  if (!isPublicMedia) {
    const user = await getSessionUser();
    if (!(await canViewTrip(user, media.tripId))) {
      return new NextResponse("Niet gevonden", { status: 404 });
    }
  }

  const key = variant === "thumb" ? media.thumbKey : variant === "original" ? media.storageKey : media.webKey ?? media.storageKey;
  if (!key) return new NextResponse("Niet gevonden", { status: 404 });

  try {
    const data = await readFile(key);
    const contentType = variant === "original" ? media.mimeType : "image/webp";
    const cacheControl = isPublicMedia ? "public, max-age=31536000, immutable" : "private, no-store";

    const range = req.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (match) {
        const total = data.length;
        let start = match[1] ? Number(match[1]) : 0;
        let end = match[2] ? Number(match[2]) : total - 1;
        if (!match[1] && match[2]) {
          start = Math.max(0, total - Number(match[2]));
          end = total - 1;
        }
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${total}` },
          });
        }
        end = Math.min(end, total - 1);
        const chunk = data.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            "Content-Type": contentType,
            "Content-Length": String(chunk.length),
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Cache-Control": cacheControl,
            "Content-Disposition": "inline",
          },
        });
      }
    }

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(data.length),
        "Accept-Ranges": "bytes",
        "Cache-Control": cacheControl,
        "Content-Disposition": "inline",
      },
    });
  } catch {
    return new NextResponse("Niet gevonden", { status: 404 });
  }
}
