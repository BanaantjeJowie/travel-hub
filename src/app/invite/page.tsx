import { Suspense } from "react";
import { InviteForm } from "@/components/invite-form";

export default function InvitePage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-ink-500">Laden…</div>}>
      <InviteForm />
    </Suspense>
  );
}
