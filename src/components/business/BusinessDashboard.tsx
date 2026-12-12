import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Users,
  Store,
  Armchair,
  Settings2,
  ArrowUpRight,
} from "lucide-react";
import type {
  WorkspaceBusiness,
  BusinessDashboardData,
} from "@/types/business";

export default function BusinessDashboard({
  businesses,
  selected,
  dashboard,
}: {
  businesses: WorkspaceBusiness[];
  selected: WorkspaceBusiness;
  dashboard: BusinessDashboardData | null;
}) {
  const profile = dashboard?.business;

  const cards = [
    { label: "Locations", value: dashboard?.statistics.locations ?? selected.locations_count, icon: MapPin },
    { label: "Business Members", value: dashboard?.statistics.employees, icon: Users },
    { label: "Outlets", value: dashboard?.statistics.outlets, icon: Store },
    { label: "Tables", value: dashboard?.statistics.tables, icon: Armchair },
  ];

  return (
    <div className="space-y-6">
      {businesses.length > 1 && (
        <section className="flex flex-wrap gap-2">
          {businesses.map((business) => (
            <Link
              key={business.organization_id}
              href={`/dashboard?business=${business.organization_id}`}
              className={`rounded-lg border px-4 py-2 text-sm ${
                selected.organization_id === business.organization_id
                  ? "border-[#575bd5] bg-[#575bd5] text-white"
                  : "border-slate-200 bg-white"
              }`}
            >
              {business.name}
            </Link>
          ))}
        </section>
      )}

      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm md:p-8">
        {profile?.has_cover && (
          <>
            <Image
              src={`/api/business/business-workspace/${profile.public_id}/branding/cover`}
              alt=""
              fill
              unoptimized
              className="object-cover opacity-10"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/50" />
          </>
        )}

        <div className="relative flex flex-wrap items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white">
            {profile?.has_logo ? (
              <Image
                src={`/api/business/business-workspace/${profile.public_id}/branding/logo`}
                alt={`${selected.name} logo`}
                width={80}
                height={80}
                unoptimized
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 size={36} className="text-[#575bd5]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-widest text-slate-500">
              Business Workspace
            </p>
            <h1 className="mt-2 break-words text-2xl font-bold md:text-3xl">
              {selected.name}
            </h1>
            <p className="mt-2 text-sm capitalize text-slate-600">
              {selected.business_type?.replaceAll("_", " ") ?? "Business operations"}
            </p>
          </div>

          {profile && (
            <Link
              href={`/business-profile?business=${profile.public_id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#575bd5]/10 text-[#575bd5] px-4 py-3 text-sm"
            >
              <Settings2 size={17} /> Edit Profile
            </Link>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">
          Business Overview
        </h2>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {cards.map(({ label, value, icon: Icon }) => (
            <div className="rounded-xl border border-slate-200 bg-white p-5" key={label}>
              <Icon size={23} className="mb-5 text-[#575bd5]" />
              <p className="text-sm text-slate-600">{label}</p>
              <p className="mt-2 text-3xl font-bold">
                {value?.toLocaleString() ?? "—"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">
          Workspace Information
        </h2>

        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-600">Business reference</dt>
            <dd className="mt-1 break-all font-medium">
              {selected.business_reference ?? "Existing business"}
            </dd>
          </div>

          <div>
            <dt className="text-slate-600">Profile status</dt>
            <dd className="mt-1 font-medium capitalize">
              {selected.onboarding_status.replaceAll("_", " ")}
            </dd>
          </div>

          <div>
            <dt className="text-slate-600">Available modules</dt>
            <dd className="mt-1 font-medium">
              {selected.enabled_modules?.length ?? "Existing permissions"}
            </dd>
          </div>

          <div>
            <dt className="text-slate-600">Currency</dt>
            <dd className="mt-1 font-medium">{profile?.currency ?? "—"}</dd>
          </div>
        </dl>

        <Link href="/account-security" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#575bd5]">
          Manage account security <ArrowUpRight size={15} />
        </Link>
      </section>

      {!dashboard && (
        <p className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
          Detailed statistics are available to authorized business owners. Other users can use their assigned operational modules.
        </p>
      )}
    </div>
  );
}
