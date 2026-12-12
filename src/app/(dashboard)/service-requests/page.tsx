import { Suspense } from "react";
import { connection } from "next/server";
import { requireWorkspacePage } from "@/lib/auth";
import ServiceRequestManagement from "@/components/service-requests/ServiceRequestManagement";

export default async function Page() {
  await connection();
  await requireWorkspacePage("/service-requests");

  return (
    <Suspense fallback={<p className="p-6">Loading service requests...</p>}>
      <ServiceRequestManagement />
    </Suspense>
  );
}
