import { connection } from "next/server";
import { Suspense } from "react";

import SessionManagement from "@/components/customer-sessions/SessionManagement";

import { requireWorkspacePage } from "@/lib/auth";

export const metadata = {
  title: "Customer Sessions | ASHBHUB IRP",
};

async function ProtectedSessionPage() {
  await connection();
  await requireWorkspacePage("/customer-sessions");

  return <SessionManagement />;
}

export default function CustomerSessionsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">
          Loading Customer Sessions...
        </div>
      }
    >
      <ProtectedSessionPage />
    </Suspense>
  );
}
