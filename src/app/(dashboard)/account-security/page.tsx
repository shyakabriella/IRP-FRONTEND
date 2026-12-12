import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import AccountSecurity from "@/components/account/AccountSecurity";
import SessionLoading from "@/components/feedback/SessionLoading";

async function ProtectedAccount() {
  const { user } = await requireUser();

  return <AccountSecurity user={user} />;
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <ProtectedAccount />
    </Suspense>
  );
}
