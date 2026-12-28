import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin-page-header";
import { AccountRequestsAdmin } from "@/components/account-requests-admin";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const requests = await prisma.accountRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
  });

  return (
    <div>
      <AdminPageHeader chip="admin.hub" title="admin.requests" description="adm.requests.subtitle" />
      <AccountRequestsAdmin requests={JSON.parse(JSON.stringify(requests))} />
    </div>
  );
}
