import { Suspense } from "react";
import Directory from "@/components/module01/Directory";
import { Skeleton } from "@/components/module01/ui";
import { requireWorkspacePage } from "@/lib/auth";

type Props = { searchParams: Promise<{ register?: string }> };
async function Content({ searchParams }: Props) {
  const [capabilities, { register }] = await Promise.all([
    requireWorkspacePage("/organizations"), searchParams,
  ]);
  return <Directory kind="organizations" capabilities={capabilities} register={register === "1"} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<Skeleton />}><Content {...props} /></Suspense>;
}
