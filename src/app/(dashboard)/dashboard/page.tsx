import { Suspense } from "react";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { backendRequest } from "@/lib/server-api";
import PlatformControlCenter from "@/components/business/PlatformControlCenter";
import BusinessDashboard from "@/components/business/BusinessDashboard";
import type { BusinessDashboardData } from "@/types/business";
import LegacyDashboard from "./LegacyDashboard";

type Props = {
  searchParams: Promise<{ business?: string }>;
};

async function DashboardContent({ searchParams }: Props) {
  await connection();

  const { user, token } = await requireUser();

  if (user.workspace?.type === "platform") {
    if (user.capabilities.module01.create_organizations) {
      return <PlatformControlCenter />;
    }

    return <LegacyDashboard />;
  }

  if (
    user.workspace?.type !== "business" ||
    user.workspace.businesses.length === 0
  ) {
    return <LegacyDashboard />;
  }

  const query = await searchParams;

  const businesses = user.workspace.businesses;

  const selected = businesses.find(
    (business) => business.organization_id === query.business,
  ) ?? businesses[0];

  let dashboard: BusinessDashboardData | null = null;

  if (selected.id) {
    try {
      const response = await backendRequest(
        `/business-workspace/${selected.id}/dashboard`,
        {},
        token,
      );

      if (response.ok) {
        const body = await response.json();

        dashboard = body.data;
      }
    } catch {
      dashboard = null;
    }
  }

  return (
    <BusinessDashboard
      businesses={businesses}
      selected={selected}
      dashboard={dashboard}
    />
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-8">Loading your workspace...</p>}>
      <DashboardContent {...props} />
    </Suspense>
  );
}
