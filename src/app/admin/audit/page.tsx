import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <div>
      <span className="chip">Hubbeheer</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Auditlog</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">Belangrijke beheeracties en wijzigingen.</p>

      <div className="mt-8 space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium text-ink-950">{l.action}</p>
              <p className="font-mono text-[11px] text-ink-400">
                {l.entity ?? "—"} {l.entityId ? `· ${l.entityId.slice(0, 8)}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-ink-600">{l.user?.name ?? "systeem"}</p>
              <p className="font-mono text-[11px] text-ink-400">{new Date(l.createdAt).toLocaleString("nl-BE")}</p>
            </div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            Nog geen activiteit gelogd.
          </div>
        )}
      </div>
    </div>
  );
}
