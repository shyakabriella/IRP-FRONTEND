import { Suspense } from "react";

import DepartmentManagement from "@/components/departments/DepartmentManagement";
import SessionLoading from "@/components/feedback/SessionLoading";

import { requireWorkspacePage } from "@/lib/auth";

async function Content() {
  await requireWorkspacePage("/departments");

  return <DepartmentManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <Content />
    </Suspense>
  );
}
