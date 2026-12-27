import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/rbac";
import { AccountView } from "@/components/account-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mijn account" };

export default async function AccountPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, avatarKey: true, globalRole: true, createdAt: true },
  });
  if (!user) redirect("/login");

  return <AccountView user={JSON.parse(JSON.stringify(user))} />;
}
