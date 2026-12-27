import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { AuditLogView } from "@/components/audit-log-view";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true } } },
  });

  return <AuditLogView logs={JSON.parse(JSON.stringify(logs))} />;
}
