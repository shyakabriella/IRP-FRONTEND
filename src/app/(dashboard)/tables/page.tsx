import { Suspense } from "react";

import TableManagement from "@/components/tables/TableManagement";
import SessionLoading from "@/components/feedback/SessionLoading";

import { requireWorkspacePage } from "@/lib/auth";

async function Content() {
  await requireWorkspacePage("/tables");

  return <TableManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <Content />
    </Suspense>
  );
}
