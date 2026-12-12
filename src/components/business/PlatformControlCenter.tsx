"use client";

import {
  Building2,
  Users,
  MapPin,
  CheckCircle2,
  Clock3,
  Plus,
  RefreshCw,
  X,
  Mail,
  Settings2,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  BusinessApiError,
  businessRequest,
} from "@/modules/business/services/business-api";
import {
  businessTypes,
  type BusinessRecord,
  type BusinessRegistration,
  type PlatformStatistics,
  type RegistrationResult,
} from "@/types/business";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white text-slate-900 px-3 py-2.5 text-sm outline-none focus:border-[#575bd5]";

const panel =
  "rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#575bd5] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#484dc2] disabled:opacity-50";

const secondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm";

const initialForm: BusinessRegistration = {
  name: "",
  business_type: "restaurant",
  structure: "single_location",
  location_name: "",
  legal_name: "",
  email: "",
  phone: "",
  address: "",
  country: "RW",
  currency: "RWF",
  timezone: "Africa/Kigali",
  owner_name: "",
  owner_email: "",
};

interface Invitation {
  owner_email: string | null;
  account_status: string;
  invitation_status: string;
  attempts: number;
  last_attempt_at: string | null;
  sent_at: string | null;
}

interface Modules {
  available_modules: Record<string, { name: string }>;
  enabled_modules: string[];
}

function explain(error: unknown) {
  if (error instanceof BusinessApiError && error.errors) {
    return Object.values(error.errors).flat().join(" ");
  }

  return error instanceof Error ? error.message : "Request failed.";
}

export default function PlatformControlCenter() {
  const [stats, setStats] = useState<PlatformStatistics | null>(null);
  const [businesses, setBusinesses] = useState<BusinessRecord[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [notice, setNotice] = useState("");
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState<RegistrationResult | null>(null);

  const [selected, setSelected] = useState<BusinessRecord | null>(null);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [modules, setModules] = useState<Modules | null>(null);
  const [tab, setTab] = useState<"invitation" | "modules">("invitation");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [dashboard, list] = await Promise.all([
        businessRequest<{ data: PlatformStatistics }>("platform/dashboard"),
        businessRequest<{
          data: BusinessRecord[];
          last_page: number;
        }>(`platform/businesses?page=${page}`),
      ]);

      setStats(dashboard.data);
      setBusinesses(list.data);
      setLastPage(list.last_page ?? 1);
    } catch (error) {
      setError(explain(error));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  const change = (key: keyof BusinessRegistration, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
  };

  async function createBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setModalError("");

    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [
          key,
          value.trim() || null,
        ]),
      );

      const response = await businessRequest<{
        data: RegistrationResult;
      }>("platform/businesses", "POST", payload);

      setResult(response.data);
      setRegister(false);
      setForm(initialForm);

      if (page === 1) await load();
      else setPage(1);
    } catch (error) {
      setModalError(explain(error));
    } finally {
      setBusy(false);
    }
  }

  async function manage(business: BusinessRecord) {
    setSelected(business);
    setInvitation(null);
    setModules(null);
    setModalError("");
    setTab("invitation");
    setBusy(true);

    try {
      const root = `platform/businesses/${business.public_id}`;

      const [invitationResult, moduleResult] = await Promise.all([
        businessRequest<{ data: Invitation }>(`${root}/invitation`),
        businessRequest<{ data: Modules }>(`${root}/modules`),
      ]);

      setInvitation(invitationResult.data);
      setModules(moduleResult.data);
    } catch (error) {
      setModalError(explain(error));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!selected || busy) return;

    setBusy(true);
    setModalError("");

    try {
      const root = `platform/businesses/${selected.public_id}/invitation`;

      await businessRequest(`${root}/resend`, "POST");

      const response = await businessRequest<{ data: Invitation }>(root);

      setInvitation(response.data);
      setNotice("Invitation request processed.");
    } catch (error) {
      setModalError(explain(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveModules() {
    if (!selected || !modules || busy) return;

    setBusy(true);
    setModalError("");

    try {
      const response = await businessRequest<{ data: Modules }>(
        `platform/businesses/${selected.public_id}/modules`,
        "PATCH",
        { enabled_modules: modules.enabled_modules },
      );

      setModules(response.data);
      setNotice("Business module configuration updated.");
    } catch (error) {
      setModalError(explain(error));
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    { name: "Total Businesses", value: stats?.total_businesses, icon: Building2 },
    { name: "Active Businesses", value: stats?.active_businesses, icon: CheckCircle2 },
    { name: "Locations", value: stats?.total_locations, icon: MapPin },
    { name: "System Users", value: stats?.total_users, icon: Users },
    { name: "Pending Onboarding", value: stats?.pending_onboarding, icon: Clock3 },
    { name: "Completed Onboarding", value: stats?.completed_onboarding, icon: CheckCircle2 },
  ];

  const visibleBusinesses = businesses.filter((business) =>
    `${business.display_name} ${business.business_reference} ${business.business_type}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const fields: {
    key: keyof BusinessRegistration;
    label: string;
    type?: string;
    required?: boolean;
  }[] = [
    { key: "name", label: "Business name", required: true },
    { key: "legal_name", label: "Legal name (optional)" },
    { key: "location_name", label: "First branch name" },
    { key: "email", label: "Business email", type: "email" },
    { key: "phone", label: "Business phone", type: "tel" },
    { key: "address", label: "Business address" },
    { key: "country", label: "Country code", required: true },
    { key: "currency", label: "Currency", required: true },
    { key: "timezone", label: "Timezone", required: true },
    { key: "owner_name", label: "Owner full name", required: true },
    { key: "owner_email", label: "Owner email", type: "email", required: true },
  ];

  return (
    <main className="w-full space-y-6 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#575bd5]">
            ASHBHUB IRP
          </p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">
            Platform Control Center
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage registered businesses and their workspaces.
          </p>
        </div>

        <button
          className={primary}
          onClick={() => {
            setModalError("");
            setRegister(true);
          }}
        >
          <Plus size={18} /> Register Business
        </button>
      </header>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
          <button aria-label="Dismiss" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {cards.map(({ name, value, icon: Icon }) => (
          <div key={name} className={`${panel} p-4`}>
            <Icon className="mb-4 text-[#575bd5]" size={22} />
            <p className="text-xs text-slate-600">{name}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {value?.toLocaleString() ?? "—"}
            </p>
          </div>
        ))}
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <h2 className="font-semibold">Registered Businesses</h2>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-slate-400" />
              <input
                className={`${inputClass} pl-9`}
                placeholder="Filter this page..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <button
              aria-label="Refresh businesses"
              className={secondary}
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                {["Business", "Type", "Structure", "Onboarding", "Action"].map(
                  (heading) => <th className="p-4 font-medium" key={heading}>{heading}</th>,
                )}
              </tr>
            </thead>
            <tbody>
              {visibleBusinesses.map((business) => (
                <tr key={business.public_id} className="border-t border-slate-100">
                  <td className="p-4">
                    <p className="font-medium">{business.display_name}</p>
                    <p className="mt-1 text-xs text-slate-600">{business.business_reference}</p>
                  </td>
                  <td className="p-4">
                    {businessTypes.find(([key]) => key === business.business_type)?.[1] ?? business.business_type}
                  </td>
                  <td className="p-4">{business.structure.replaceAll("_", " ")}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs ${
                      business.onboarding_status === "completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}>
                      {business.onboarding_status}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      className={secondary}
                      onClick={() => void manage(business)}
                    >
                      <Settings2 size={15} /> Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading ? (
            <p className="p-10 text-center text-sm text-slate-600">Loading businesses...</p>
          ) : visibleBusinesses.length === 0 ? (
            <div className="p-12 text-center">
              <Building2 className="mx-auto mb-3 text-slate-400" size={36} />
              <p className="font-medium">No businesses found</p>
              <p className="mt-1 text-sm text-slate-600">
                Existing legacy organizations may not yet have business profiles.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 p-4">
          <span className="text-sm text-slate-600">Page {page} of {lastPage}</span>
          <div className="flex gap-2">
            <button className={secondary} disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button>
            <button className={secondary} disabled={page >= lastPage || loading} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </section>

      {register && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <section role="dialog" aria-modal="true" aria-label="Register business" className={`${panel} max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-5 md:p-7`}>
            <header className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Register New Business</h2>
                <p className="mt-1 text-sm text-slate-600">
                  The owner account and first location are created automatically.
                </p>
              </div>
              <button aria-label="Close" disabled={busy} onClick={() => setRegister(false)}><X /></button>
            </header>

            {modalError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{modalError}</p>}

            <form onSubmit={createBusiness} className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1.5 text-sm">
                  <span>Business type</span>
                  <select className={inputClass} value={form.business_type} onChange={(event) => change("business_type", event.target.value)}>
                    {businessTypes.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                  </select>
                </label>

                <label className="space-y-1.5 text-sm">
                  <span>Business structure</span>
                  <select className={inputClass} value={form.structure} onChange={(event) => change("structure", event.target.value)}>
                    <option value="single_location">Single location</option>
                    <option value="multiple_locations">Multiple locations</option>
                  </select>
                </label>

                {fields.map((field) => (
                  <label key={field.key} className="space-y-1.5 text-sm">
                    <span>{field.label}{field.required ? " *" : ""}</span>
                    <input
                      className={inputClass}
                      type={field.type ?? "text"}
                      required={field.required}
                      value={form[field.key]}
                      onChange={(event) => change(field.key, event.target.value)}
                    />
                  </label>
                ))}
              </div>

              <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                The owner must create a secure password and complete the business profile before accessing operational modules.
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" disabled={busy} className={secondary} onClick={() => setRegister(false)}>Cancel</button>
                <button type="submit" disabled={busy} className={primary}>
                  {busy ? "Creating business..." : "Create Business"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section role="dialog" aria-modal="true" aria-label="Business created" className={`${panel} w-full max-w-md space-y-4 p-6`}>
            <CheckCircle2 className="text-emerald-600" size={36} />
            <h2 className="text-xl font-bold">Business created successfully</h2>
            <p className="font-medium">{result.business.name}</p>
            <dl className="space-y-2 text-sm">
              <dt className="text-slate-600">Business reference</dt>
              <dd>{result.business.reference}</dd>
              <dt className="text-slate-600">Owner email</dt>
              <dd>{result.owner.email}</dd>
              <dt className="text-slate-600">Invitation status</dt>
              <dd>{result.invitation_status.replaceAll("_", " ")}</dd>
            </dl>

            {result.temporary_password && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="font-medium">One-time temporary credential</p>
                <p className="my-2 break-all font-mono">{result.temporary_password}</p>
                <p className="text-xs">Share securely with the authorized owner only. Do not store in ordinary messages.</p>
              </div>
            )}

            <button className={`${primary} w-full`} onClick={() => setResult(null)}>Done</button>
          </section>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <section role="dialog" aria-modal="true" aria-label="Manage business" className={`${panel} max-h-[92dvh] w-full max-w-2xl overflow-y-auto p-5`}>
            <header className="mb-5 flex justify-between">
              <div>
                <h2 className="text-xl font-bold">{selected.display_name}</h2>
                <p className="text-xs text-slate-600">{selected.business_reference}</p>
              </div>
              <button aria-label="Close" disabled={busy} onClick={() => setSelected(null)}><X /></button>
            </header>

            <nav className="mb-5 flex gap-2">
              <button className={tab === "invitation" ? primary : secondary} onClick={() => setTab("invitation")}><Mail size={16} /> Invitation</button>
              <button className={tab === "modules" ? primary : secondary} onClick={() => setTab("modules")}><Settings2 size={16} /> Modules</button>
            </nav>

            {modalError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{modalError}</p>}

            {tab === "invitation" && invitation && (
              <div className="space-y-4">
                {Object.entries(invitation).map(([key, value]) => (
                  <div key={key} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-3 text-sm">
                    <span className="text-slate-600 capitalize">{key.replaceAll("_", " ")}</span>
                    <span className="font-medium">{value ?? "—"}</span>
                  </div>
                ))}
                <button className={primary} disabled={busy || invitation.account_status !== "awaiting_activation"} onClick={() => void resend()}>
                  <Mail size={16} /> Resend Invitation
                </button>
              </div>
            )}

            {tab === "modules" && modules && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Select the operational modules available to this business.
                </p>

                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(modules.available_modules).map(([key, module]) => (
                    <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm">
                      {module.name}
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#575bd5]"
                        checked={modules.enabled_modules.includes(key)}
                        disabled={busy}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setModules((old) => old ? {
                            ...old,
                            enabled_modules: checked
                              ? [...old.enabled_modules, key]
                              : old.enabled_modules.filter((item) => item !== key),
                          } : old);
                        }}
                      />
                    </label>
                  ))}
                </div>

                <button className={primary} disabled={busy} onClick={() => void saveModules()}>
                  Save Module Configuration
                </button>
              </div>
            )}

            {busy && <p className="mt-3 text-sm text-slate-600">Processing...</p>}
          </section>
        </div>
      )}
    </main>
  );
}
