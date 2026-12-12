import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  background,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">

      <div className="mb-4 flex items-center justify-between gap-2">

        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {title}
        </p>

        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${background} ${color}`}>
          <Icon size={21} strokeWidth={1.8} />
        </div>

      </div>

      <h3 className="text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">
        {description}
      </p>

    </div>
  );
}
