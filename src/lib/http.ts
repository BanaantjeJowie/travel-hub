import { NextResponse } from "next/server";
import { ForbiddenError, UnauthorizedError } from "./rbac";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleError(err: unknown) {
  if (err instanceof UnauthorizedError) return jsonError(err.message, 401);
  if (err instanceof ForbiddenError) return jsonError(err.message, 403);
  if (err instanceof Error) {
    console.error("[api]", err.message);
    if (err.name.startsWith("PrismaClient")) {
      return jsonError("Er is een fout opgetreden", 500);
    }
    return jsonError(err.message, 400);
  }
  return jsonError("Onbekende fout", 500);
}

export function clientIp(req: Request): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() ?? null;
  return req.headers.get("x-real-ip");
}
