"use client";
import HotelLogoUpload from "./HotelLogoUpload";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ModuleError, request, query, useData, type Page, type RecordRow, type Kind } from "./client";
import { Feedback, Options, Pagination, button, card, input, primary } from "./ui";

export const businessTypes = ["hotel", "restaurant", "bar", "resort"];
export const organizationTypes = ["independent", "group"];
type Field = { key: string; label: string; max?: number; type?: string; pattern?: string; required?: boolean; choices?: string[] };

export function profileFields(kind: Kind): Field[] {
  const common = [
    { key: "name", label: "Name", max: 255, required: true },
    { key: "email", label: "Email", type: "email", max: 255 },
    { key: "phone", label: "Phone", type: "tel", max: 40 },
    { key: "website", label: "Website", type: "url", pattern: "https?://.+", max: 2048 },
    { key: "country", label: "Country code", pattern: "[A-Za-z]{2}", max: 2 },
  ];
  return kind === "organizations" ? [...common,
    { key: "type", label: "Organization type", choices: organizationTypes, required: true },
    { key: "legal_name", label: "Legal name", max: 255 },
    { key: "registration_number", label: "Registration number", max: 255 },
  ] : [...common,
    { key: "code", label: "Property code", max: 32, pattern: "[A-Za-z0-9][A-Za-z0-9_\\-]*", required: true },
    { key: "business_type", label: "Business type", choices: businessTypes, required: true },
    { key: "logo_url", label: "Logo URL", type: "url", pattern: "https://.+", max: 2048 },
    { key: "province", label: "Province", max: 255 },
    { key: "district", label: "District", max: 255 },
    { key: "sector", label: "Sector", max: 255 },
    { key: "address", label: "Address", max: 500 },
    { key: "description", label: "Description", max: 10000 },
  ];
}

export default function ProfileForm({ kind, profile, allowOrganizationCreate, cancel, saved }: {
  kind: Kind; profile?: RecordRow; allowOrganizationCreate?: boolean;
  cancel: () => void; saved: (record: RecordRow) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const needsParent = kind === "hotels" && !profile;
  const parents = useData<Page<RecordRow>>(needsParent ? query("organizations", { status: "active", page, search }) : null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body: Record<string, string | null> = {};
    for (const [key, value] of new FormData(event.currentTarget)) {
      const text = String(value).trim() || null;
      if (!profile || (profile[key] ?? null) !== text) body[key] = text;
    }
    setBusy(true);
    setError("");
    setFields({});
    try {
      const path = profile ? `${kind}/${profile.id}` : kind;
      if (kind === "hotels" && !profile) {
        Object.assign(body, {
          code: "HTL-" + crypto.randomUUID()
            .replaceAll("-", "")
            .slice(0, 20)
            .toUpperCase(),
        });
      }

      if (kind === "hotels") {
        Reflect.deleteProperty(body, "description");
        Reflect.deleteProperty(body, "logo_url");

        if (profile) {
          Reflect.deleteProperty(body, "code");
        }
      }

      saved((await request<{ data: RecordRow }>(path, profile ? "PATCH" : "POST", body)).data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Profile could not be saved.");
      if (cause instanceof ModuleError) setFields(cause.fields);
    } finally { setBusy(false); }
  }

  return <form method="post" onSubmit={submit} className={card}>
    <h2 className="mb-4 text-lg font-semibold">{profile ? "Edit" : "Register"} {kind === "hotels" ? "hotel" : "organization"}</h2>
    <Feedback error={error} />
    <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">

      {kind === "hotels" && (
        <div className="sm:col-span-2">
          <HotelLogoUpload />

          <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-700">
            {profile
              ? `Property code: ${String(profile.code ?? "—")}`
              : "The property code will be generated automatically."}
          </div>
        </div>
      )}

      {needsParent && <div className="grid gap-2 sm:col-span-2">
        <label className="grid gap-1 text-sm">Find an active organization<input className={input} value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
        <label className="grid gap-1 text-sm">Organization
          <select className={input} name="organization" required defaultValue="">
            <option value="" disabled>Select an organization</option>
            {parents.data?.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          {fields.organization && <span className="text-red-700">{fields.organization[0]}</span>}
        </label>
        <Feedback error={parents.error} />
        {!parents.data && !parents.error && <p role="status" className="text-sm">Loading organizations…</p>}
        {parents.data?.meta.total === 0 && <p className="text-sm">No matching active organizations. {allowOrganizationCreate && <Link className="text-[#575bd5] underline" href="/organizations?register=1">Register an organization</Link>}</p>}
        {parents.data && parents.data.meta.last_page > 1 && <Pagination meta={parents.data.meta} change={setPage} />}
      </div>}
      {profileFields(kind)
      .filter(({ key }) =>
        kind !== "hotels" ||
        !["code", "description", "logo_url"].includes(key)
      )
      .map(({ key, label, type, max, pattern, required, choices }) => <label key={key} className="grid gap-1 text-sm">
        {label}
        {choices ? <select name={key} required={required} defaultValue={String(profile?.[key] ?? "")} className={input}><option value="" disabled>Choose {label.toLowerCase()}</option><Options values={choices} /></select>
          : key === "description" ? <textarea name={key} className={input} defaultValue={String(profile?.[key] ?? "")} maxLength={max} />
            : <input name={key} className={input} type={type} required={required} defaultValue={String(profile?.[key] ?? "")} maxLength={max} pattern={pattern} />}
        {fields[key] && <span className="text-red-700">{fields[key][0]}</span>}
      </label>)}
      <div className="flex gap-2 sm:col-span-2"><button className={primary} type="submit">{busy ? "Saving…" : "Save profile"}</button><button className={button} type="button" onClick={cancel}>Cancel</button></div>
    </fieldset>
  </form>;
}
