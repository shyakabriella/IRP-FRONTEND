import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProfileDetails from "@/components/module01/ProfileDetails";
import { Skeleton } from "@/components/module01/ui";
import { requireWorkspacePage } from "@/lib/auth";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ restore?: string }> };
async function Content({ params, searchParams }: Props) {
  const [capabilities, { id }, { restore }] = await Promise.all([
    requireWorkspacePage("/organizations"), params, searchParams,
  ]);
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(id)) notFound();
  return <ProfileDetails key={id} kind="organizations" id={id} restore={restore === "1"} viewParent={capabilities.view_organizations} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<Skeleton />}><Content {...props} /></Suspense>;
}
