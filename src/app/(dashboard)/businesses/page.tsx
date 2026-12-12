import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import PlatformControlCenter from "@/components/business/PlatformControlCenter";

async function BusinessContent() {
  await connection();

  const { user } = await requireUser();

  if (user.workspace?.type !== "platform") {
    redirect("/dashboard");
  }

  return <PlatformControlCenter />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8">Loading businesses...</div>}>
      <BusinessContent />
    </Suspense>
  );
}
