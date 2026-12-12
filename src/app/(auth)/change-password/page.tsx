import { Suspense } from "react";
import PasswordForm from "@/components/auth/PasswordForm";
import { requireUser } from "@/lib/auth";

async function ChangePassword() {
  await requireUser(true);
  return <PasswordForm action="change-password" />;
}

export default function Page() {
  return <Suspense><ChangePassword /></Suspense>;
}
