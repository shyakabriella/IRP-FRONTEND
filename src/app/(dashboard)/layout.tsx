import { redirect } from "next/navigation";
import { businessNavigationPages } from "@/lib/business-navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import DashboardShell from "@/components/layout/DashboardShell";
import { requireUser } from "@/lib/auth";
import SessionLoading from "@/components/feedback/SessionLoading";
import { authorizedWorkspacePages } from "@/lib/user-management-access";

async function AuthenticatedDashboard({ children }: { children: ReactNode }) {
  await connection();
  const { user } = await requireUser();

  if (user.workspace?.requires_onboarding) {
    redirect("/business-onboarding");
  }

  return <DashboardShell user={user} allowedPages={businessNavigationPages(user, await authorizedWorkspacePages())}>{children}</DashboardShell>;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<SessionLoading />}><AuthenticatedDashboard>{children}</AuthenticatedDashboard></Suspense>;
}
