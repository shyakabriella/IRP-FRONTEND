import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RoleDetails } from "@/components/module01/Catalog";
import { Skeleton } from "@/components/module01/ui";
import { requireWorkspacePage } from "@/lib/auth";

type Props = { params: Promise<{ id: string }> };
async function Content({ params }: Props) {
  await requireWorkspacePage("/roles");
  const { id } = await params;
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(id)) notFound();
  return <RoleDetails id={id} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<Skeleton />}><Content {...props} /></Suspense>;
}
