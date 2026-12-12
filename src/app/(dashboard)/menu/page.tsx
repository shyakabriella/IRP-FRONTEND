import { Suspense } from "react";
import { connection } from "next/server";

import MenuManagement from "@/components/menu/MenuManagement";

import { requireWorkspacePage } from "@/lib/auth";

export const metadata = {
  title: "Digital Menu | ASHBHUB IRP",
};

async function ProtectedMenuPage() {
  await connection();

  await requireWorkspacePage("/menu");

  return <MenuManagement />;
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">
          Loading Digital Menu Management...
        </div>
      }
    >
      <ProtectedMenuPage />
    </Suspense>
  );
}
