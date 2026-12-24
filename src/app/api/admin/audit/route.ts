import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { jsonError } from "@/lib/http";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return jsonError("Niet ingelogd", 401);
  if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 100), 500);
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { user: { select: { name: true, email: true } } },
  });
  return NextResponse.json({ logs });
}
