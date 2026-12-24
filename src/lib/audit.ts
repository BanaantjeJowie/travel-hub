import { prisma } from "./db";

export async function audit(
  action: string,
  opts: { userId?: string | null; entity?: string; entityId?: string; detail?: unknown; ip?: string | null } = {},
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        userId: opts.userId ?? null,
        entity: opts.entity ?? null,
        entityId: opts.entityId ?? null,
        detail: (opts.detail ?? undefined) as never,
        ip: opts.ip ?? null,
      },
    });
  } catch (err) {
    console.error("[audit] failed", action, err);
  }
}
