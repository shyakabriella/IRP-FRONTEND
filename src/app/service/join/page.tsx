import CustomerService from "@/components/customer-service/CustomerService";

export const metadata = {
  title: "Join Dining Session",
  referrer: "no-referrer" as const,
  robots: {
    index: false,
    follow: false,
  },
};

export default function JoinPage() {
  return <CustomerService mode="join" />;
}
