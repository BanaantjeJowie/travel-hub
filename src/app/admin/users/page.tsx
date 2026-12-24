import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin, isHubOwner } from "@/lib/rbac";
import { UsersAdmin } from "@/components/users-admin";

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
      <span className="chip">Hubbeheer</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Gebruikers</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">
        Globale accounts. Alleen de Hub Owner kan gegevens, rollen en wachtwoorden wijzigen.
      </p>
      <UsersAdmin
        users={JSON.parse(JSON.stringify(users))}
        people={JSON.parse(JSON.stringify(people))}
        canEdit={isHubOwner(user)}
        currentUserId={user!.id}
      />
    </div>
  );
}
