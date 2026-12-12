import { Suspense } from "react";

import QrManagement from "@/components/qr-codes/QrManagement";

import { requireWorkspacePage } from "@/lib/auth";

export const metadata = {
  title: "QR Codes | ASHBHUB IRP",
};

async function ProtectedQrPage() {
  await requireWorkspacePage("/qr-codes");

  return <QrManagement />;
}

export default function QrCodesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">
          Loading QR Code Management...
        </div>
      }
    >
      <ProtectedQrPage />
    </Suspense>
  );
}
