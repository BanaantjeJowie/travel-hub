import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin, isHubOwner } from "@/lib/rbac";
import { UsersAdmin } from "@/components/users-admin";
import { AdminPageHeader } from "@/components/admin-page-header";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await getSessionUser();
  if (!isHubAdmin(user)) redirect("/admin");

  const [users, people] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        globalRole: true,
        isActive: true,
        createdAt: true,
        person: { select: { id: true, slug: true, displayName: true } },
        _count: { select: { memberships: true } },
      },
    }),
    prisma.person.findMany({
      orderBy: { displayName: "asc" },
      select: { id: true, displayName: true, slug: true },
    }),
  ]);

  return (
    <div>
      <AdminPageHeader chip="admin.hub" title="admin.users" description="adm.users.subtitle" />
      <UsersAdmin
        users={JSON.parse(JSON.stringify(users))}
        people={JSON.parse(JSON.stringify(people))}
        canEdit={isHubOwner(user)}
        currentUserId={user!.id}
      />
    </div>
  );
}
