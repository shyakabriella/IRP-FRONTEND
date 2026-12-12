import { Suspense } from "react";

import UserManagement from "@/components/users/UserManagement";
import SessionLoading from "@/components/feedback/SessionLoading";

import {
  requireUserManagement,
} from "@/lib/user-management-access";

async function Content() {
  const { user } = await requireUserManagement();

  return (
    <UserManagement currentUserId={user.id} />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<SessionLoading />}>
      <Content />
    </Suspense>
  );
}
