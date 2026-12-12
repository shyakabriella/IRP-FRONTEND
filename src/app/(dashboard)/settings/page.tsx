import { Suspense } from "react";

import SettingsManagement from "@/components/settings/SettingsManagement";
import SessionLoading from "@/components/feedback/SessionLoading";
import { requireSettingsAccess } from "@/lib/settings-access";

async function Content() {
  await requireSettingsAccess();

  return <SettingsManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <Content />
    </Suspense>
  );
}
