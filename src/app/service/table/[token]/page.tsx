import CustomerService from "@/components/customer-service/CustomerService";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Welcome | ASHBHUB IRP",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

export default async function TablePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!/^[a-f0-9]{64}$/.test(token)) {
    notFound();
  }

  return (
    <CustomerService
      mode="table"
      token={token}
    />
  );
}
