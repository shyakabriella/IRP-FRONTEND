"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ModuleError, query, request, useData, type Page, type RecordRow } from "./client";
import { Feedback, Options, Pagination, Skeleton, Table, button, card, input, primary } from "./ui";

type Permission = { slug: string; description: string };
type Role = RecordRow & {
  slug: string;
  scope: string;
  description: string | null;
  is_system: boolean;
  can_update: boolean;
};

export default function Catalog({ kind, hotel }: { kind: "roles" | "permissions"; hotel?: string }) {
  const [filters, setFilters] = useState({ search: "", scope: "", status: "", page: 1 });
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const roles = kind === "roles";
  const list = useData<Page<Role | Permission>>(query(kind, {
    search: filters.search, page: filters.page,
    ...(roles ? { status: filters.status, scope: filters.scope } : {}),
    ...(hotel ? { hotel } : {}),
  }), revision);

  return <section className={`${card} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-semibold capitalize">{hotel ? "Hotel roles" : kind}</h1>
      {hotel && list.data?.capabilities?.can_create === true && <button className={primary} onClick={() => setEditing("new")}>Create custom role</button>}
    </div>
    <Feedback error={list.error} notice={notice} />
    {hotel && editing && <RoleForm key={editing === "new" ? "new" : editing.id} hotel={hotel}
      assignable={list.data?.capabilities?.assignable_permissions ?? []}
      role={editing === "new" ? undefined : editing}
      cancel={() => setEditing(null)} saved={() => { setEditing(null); setRevision((value) => value + 1); setNotice("Custom role saved."); }} />}
    <form className="flex flex-wrap gap-2" onSubmit={(event) => {
      event.preventDefault();
      const search = String(new FormData(event.currentTarget).get("search") ?? "").trim();
      setFilters({ ...filters, search, page: 1 });
    }}>
      <input className={input} aria-label={`Search ${kind}`} placeholder={`Search ${kind}`} name="search" maxLength={100} />
      <button className={button}>Search</button>
      {roles && <select aria-label="Role status" className={input} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}>
        <option value="">All statuses</option><Options values={["active", "inactive"]} />
      </select>}
      {roles && !hotel && <select aria-label="Role scope" className={input} value={filters.scope} onChange={(event) => setFilters({ ...filters, scope: event.target.value, page: 1 })}>
        <option value="">All scopes</option><Options values={["platform", "organization", "hotel"]} />
      </select>}
    </form>
    {!list.data && !list.error && <Skeleton />}
    {list.data && <>
      {list.data.data.length > 0 ? <Table columns={roles ? ["Name", "Scope", "Status", "Permissions"] : ["Permission", "Description"]}>
        {list.data.data.map((entry) => "id" in entry ? <tr key={entry.id}>
          <td>{hotel ? <details><summary className="cursor-pointer font-medium text-[#575bd5]">{entry.name}</summary><p className="my-2">{entry.description}</p><ul className="mb-2">{entry.permissions?.map((slug) => <li key={slug}>{slug}</li>)}</ul>
            {entry.is_system
              ? <p className="text-xs text-slate-500">Protected system role</p>
              : entry.can_update === true
                ? <button className={button} onClick={() => setEditing(entry)}>Edit custom role</button>
                : <p className="text-xs text-slate-500">Read-only role</p>}</details> : <Link className="font-medium text-[#575bd5]" href={`/roles/${entry.id}`}>{entry.name}</Link>}<p className="text-xs text-slate-500">{entry.slug}</p></td>
          <td>{entry.scope}</td><td>{entry.status}</td><td>{entry.permissions?.length ?? "—"}</td>
        </tr> : <tr key={entry.slug}><td className="font-medium">{entry.slug}</td><td>{entry.description}</td></tr>)}
      </Table> : <p className="py-4 text-sm text-slate-600">No matching {kind}.</p>}
      <Pagination meta={list.data.meta} change={(page) => setFilters({ ...filters, page })} />
    </>}
  </section>;
}

export function RoleDetails({ id }: { id: string }) {
  const role = useData<{ data: Role }>(`roles/${id}`);
  return <section className={card}>
    <Link href="/roles" className="text-sm text-[#575bd5]">Back to roles</Link>
    <Feedback error={role.error} />
    {!role.data && !role.error && <Skeleton />}
    {role.data && <>
      <h1 className="mt-3 text-xl font-semibold">{role.data.data.name}</h1>
      <p className="my-2 text-sm">{role.data.data.description}</p>
      <p className="text-sm text-slate-600">{role.data.data.slug} · {role.data.data.scope} · {role.data.data.status}</p>
      <h2 className="mt-5 font-semibold">Permissions</h2>
      <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">{role.data.data.permissions?.map((slug) => <li key={slug}>{slug}</li>)}</ul>
    </>}
  </section>;
}

function RoleForm({ hotel, role, saved, cancel, assignable }: {
  hotel: string;
  role?: Role;
  saved: () => void;
  cancel: () => void;
  assignable: string[];
}) {
  const [grants, setGrants] = useState(role?.permissions ?? []);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const canChangeGrants = assignable.length > 0
    && (role?.permissions ?? []).every((slug) => assignable.includes(slug));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const changed = grants.length !== (role?.permissions?.length ?? 0) || grants.some((slug) => !role?.permissions?.includes(slug));
    setBusy(true); setError(""); setFields({});
    try {
      await request(`hotels/${hotel}/roles${role ? `/${role.id}` : ""}`, role ? "PATCH" : "POST", {
        ...form, ...(changed ? { permissions: grants } : {}),
      });
      saved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save role.");
      if (cause instanceof ModuleError) setFields(cause.fields);
    } finally { setBusy(false); }
  }

  return <form method="post" onSubmit={submit} className="rounded-lg border border-slate-200 p-4">
    <h2 className="font-semibold">{role ? `Edit ${role.name}` : "New custom hotel role"}</h2>
    <Feedback error={error} />
    <fieldset disabled={busy} className="mt-3 grid gap-3">
      <label className="grid gap-1 text-sm">Name<input className={input} name="name" defaultValue={role?.name} required maxLength={255} /></label>
      {!role && <label className="grid gap-1 text-sm">Slug<input className={input} name="slug" required maxLength={100} pattern="[a-z][a-z0-9_]*" /></label>}
      <label className="grid gap-1 text-sm">Description<textarea className={input} name="description" defaultValue={role?.description ?? ""} required maxLength={2000} /></label>
      <label className="grid gap-1 text-sm">Status<select className={input} name="status" defaultValue={role?.status ?? "active"}><Options values={["active", "inactive"]} /></select></label>
      <div className="grid gap-2 text-sm">
        <p className="font-medium">
          Permission grants · {grants.length} selected
        </p>

        {!canChangeGrants && (
          <p className="rounded-lg bg-slate-50 p-3 text-slate-500">
            Permission assignment is unavailable for this role.
          </p>
        )}

        {Array.from(new Set([...assignable, ...grants])).map((slug) => (
          <label key={slug} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={grants.includes(slug)}
              disabled={
                !canChangeGrants ||
                !assignable.includes(slug) ||
                (grants.length >= 20 && !grants.includes(slug))
              }
              onChange={(event) => setGrants(
                event.target.checked
                  ? [...grants, slug]
                  : grants.filter((value) => value !== slug)
              )}
            />
            {slug}
          </label>
        ))}
      </div>
      {Object.entries(fields).map(([key, messages]) => <p key={key} className="text-sm text-red-700">{messages[0]}</p>)}
      <div className="flex gap-2"><button className={primary}>{busy ? "Saving…" : "Save role"}</button><button type="button" className={button} onClick={cancel}>Cancel</button></div>
    </fieldset>
  </form>;
}
