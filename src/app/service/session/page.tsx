import CustomerService from "@/components/customer-service/CustomerService";

export const metadata = {
  title: "My Dining Session",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

export default function SessionPage() {
  return <CustomerService mode="session" />;
}
