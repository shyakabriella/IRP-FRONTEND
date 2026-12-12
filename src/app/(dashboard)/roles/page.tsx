import { Suspense } from "react";
import Catalog from "@/components/module01/Catalog";
import { Skeleton } from "@/components/module01/ui";
import { requireWorkspacePage } from "@/lib/auth";

async function Content() {
  await requireWorkspacePage("/roles");
  return <Catalog kind="roles" />;
}

export default function Page() {
  return <Suspense fallback={<Skeleton />}><Content /></Suspense>;
}
