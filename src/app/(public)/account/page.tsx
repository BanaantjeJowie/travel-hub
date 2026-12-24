import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/rbac";
import { AvatarUploader } from "@/components/avatar-uploader";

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

  return (
    <div className="shell max-w-2xl py-14">
      <span className="chip">Account</span>
      <h1 className="display mt-4 text-4xl text-ink-950">Mijn account</h1>
      <p className="mt-3 text-sm text-ink-500">Beheer je profielfoto en bekijk je accountgegevens.</p>

      <section className="card mt-8 p-6">
        <h2 className="display text-xl text-ink-950">Profielfoto</h2>
        <p className="mt-1 text-sm text-ink-500">Deze foto verschijnt bij je naam in de beheeromgeving en bij je bijdragen.</p>
        <div className="mt-5">
          <AvatarUploader userId={user.id} name={user.name} hasAvatar={!!user.avatarKey} size={72} />
        </div>
      </section>

      <section className="card mt-4 p-6">
        <h2 className="display text-xl text-ink-950">Gegevens</h2>
        <dl className="mt-4 divide-y rule text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-500">Naam</dt>
            <dd className="text-ink-950">{user.name}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-500">E-mail</dt>
            <dd className="text-ink-950">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-500">Rol</dt>
            <dd className="text-ink-950">{user.globalRole.toLowerCase().replace("_", " ")}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-ink-400">Naam, e-mail en wachtwoord wijzig je via de hubbeheerder.</p>
      </section>
    </div>
  );
}
