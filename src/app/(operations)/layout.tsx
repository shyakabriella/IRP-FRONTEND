import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/lib/auth";

async function StaffOperations({ children }: { children: ReactNode }) {
  await requireUser();
  return <>{children}</>;
}

export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense><StaffOperations>{children}</StaffOperations></Suspense>;
}
