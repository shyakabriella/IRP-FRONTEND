import CustomerService from "@/components/customer-service/CustomerService";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata = {
  title: "Restaurant Customer Service",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

async function TableContent({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
  }>;
}) {
  const { token } = await searchParams;

  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) notFound();

  return (
    <CustomerService
      mode="table"
      token={token}
    />
  );
}

export default function TablePage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<p>Loading restaurant...</p>}>
      <TableContent searchParams={searchParams} />
    </Suspense>
  );
}
