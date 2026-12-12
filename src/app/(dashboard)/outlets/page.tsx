import { Suspense } from "react";

import OutletManagement from "@/components/outlets/OutletManagement";
import SessionLoading from "@/components/feedback/SessionLoading";

import { requireWorkspacePage } from "@/lib/auth";

async function Content() {
  await requireWorkspacePage("/outlets");

  return <OutletManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <Content />
    </Suspense>
  );
}
