import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);
    await prisma.invitation.update({ where: { id }, data: { status: "REVOKED" } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
