import { Armchair, BellRing, CalendarDays, ClipboardList, Wallet } from "lucide-react";
import { Suspense } from "react";
import Link from "next/link";
import { visibleNavigation } from "@/config/navigation";
import { authorizedWorkspacePages } from "@/lib/user-management-access";
import StatCard from "@/components/dashboard/StatCard";

const stats = [
  {
    title: "Today's revenue",
    value: "—",
    description: "Data integration pending",
    icon: Wallet,
    color: "text-indigo-600",
    background: "bg-indigo-50",
  },
  {
    title: "Total orders",
    value: "—",
    description: "Data integration pending",
    icon: ClipboardList,
    color: "text-blue-600",
    background: "bg-blue-50",
  },
  {
    title: "Occupied tables",
    value: "—",
    description: "Data integration pending",
    icon: Armchair,
    color: "text-emerald-600",
    background: "bg-emerald-50",
  },
  {
    title: "Pending requests",
    value: "—",
    description: "Data integration pending",
    icon: BellRing,
    color: "text-orange-600",
    background: "bg-orange-50",
  },
];

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
            Management overview
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome to IRP
          </h1>
          <p className="mt-2 text-sm text-slate-500">Monitor your hotel and restaurant operations.</p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600">
          <CalendarDays size={17} />
          Weekly overview
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <PendingPanel title="Revenue overview" className="xl:col-span-2" chart />
        <PendingPanel title="Orders by outlet" chart />
      </section>

      <Suspense fallback={<div aria-label="Loading quick actions" className="h-28 animate-pulse rounded-xl bg-white" />}>
        <QuickActions />
      </Suspense>

      <PendingPanel title="Recent orders" />
    </div>
  );
}

function PendingPanel({ title, className = "", chart = false }: {
  title: string;
  className?: string;
  chart?: boolean;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <p className={`mt-4 text-sm text-slate-500 ${chart ? "grid h-[260px] place-items-center rounded-lg bg-slate-50" : "border-t border-slate-100 py-6 text-center"}`}>
        Data integration pending
      </p>
    </section>
  );
}


async function QuickActions() {
  const actions = visibleNavigation(await authorizedWorkspacePages()).flatMap((group) => group.items)
    .filter((item) => item.href !== "/dashboard");
  return actions.length > 0 ? (
<section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Quick actions</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {actions.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="flex flex-col items-center gap-3 rounded-xl border border-slate-100 px-2 py-5 text-center text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon size={21} />
                </span>
                {label}
              </Link>
            ))}
          </div>
        </section>
  ) : null;
}
