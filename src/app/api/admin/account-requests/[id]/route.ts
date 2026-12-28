import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

const schema = z.object({ status: z.enum(["PENDING", "HANDLED", "REJECTED"]) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);
    const { id } = await ctx.params;
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError("Ongeldige invoer");

    const existing = await prisma.accountRequest.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError("Niet gevonden", 404);

    const request = await prisma.accountRequest.update({ where: { id }, data: { status: parsed.data.status } });
    await audit("account.request.status", { userId: user.id, entity: "AccountRequest", entityId: id, detail: parsed.data });
    return NextResponse.json({ request });
  } catch (err) {
    return handleError(err);
  }
}
