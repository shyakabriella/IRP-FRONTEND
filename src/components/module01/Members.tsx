"use client";
import { useState, type FormEvent } from "react";
import { query, request, useData, type Kind, type Page, type RecordRow } from "./client";
import { Feedback, Pagination, Skeleton, Table, button, card, input, primary } from "./ui";

export default function Members({ kind, profile }: { kind: Kind; profile: RecordRow }) {
  const hotel = kind === "hotels";
  const path = `${kind}/${profile.id}/members`;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<RecordRow | "new" | null>(null);
  const [feedback, setFeedback] = useState<{ error?: string; notice?: string }>({});
  const list = useData<Page<RecordRow>>(query(path, { page, search, status }), revision);

  function refreshed(notice: string) {
    setEditing(null);
    setRevision((value) => value + 1);
    setFeedback({ notice });
  }

  async function remove(member: RecordRow) {
    if (!window.confirm(`Deactivate membership for ${member.name} and revoke affected grants?`)) return;
    try {
      await request(`${path}/${member.id}`, "DELETE");
      refreshed("Membership deactivated.");
    } catch (cause) { setFeedback({ error: cause instanceof Error ? cause.message : "Removal failed." }); }
  }

  return <section className={card}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Membership</h2>
      {list.data && profile.status === "active" && <button className={button} onClick={() => setEditing("new")}>Enroll member</button>}
    </div>
    <Feedback error={list.error ?? feedback.error} notice={feedback.notice} />
    {editing && <MemberForm key={editing === "new" ? "new" : editing.id} path={path} hotel={hotel} profile={profile}
      member={editing === "new" ? undefined : editing} cancel={() => setEditing(null)} saved={refreshed} />}
    {!list.data && !list.error && <Skeleton />}
    {list.data && <>
      <form className="my-4 flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault(); setSearch(String(new FormData(event.currentTarget).get("search") ?? "").trim()); setPage(1);
      }}>
        <input className={input} name="search" maxLength={100} aria-label="Search members" placeholder="Search members" />
        <button className={button}>Search</button>
        <select className={input} aria-label="Membership status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
      </form>
      {list.data.data.length ? <Table columns={["Name", "Status", "Actions"]}>
        {list.data.data.map((member) => <tr key={member.id}><td>{member.name}</td><td>{member.status}</td><td>
          {profile.status === "active" && <div className="flex gap-2">
            <button className={button} onClick={() => setEditing(member)}>Replace roles</button>
            {member.status === "active" && <button className={button} onClick={() => remove(member)}>Deactivate</button>}
          </div>}
        </td></tr>)}
      </Table> : <p className="py-4 text-sm text-slate-600">No matching members.</p>}
      <Pagination meta={list.data.meta} change={setPage} />
    </>}
  </section>;
}

function MemberForm({ path, hotel, profile, member, cancel, saved }: {
  path: string; hotel: boolean; profile: RecordRow; member?: RecordRow; cancel: () => void; saved: (notice: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [parentPage, setParentPage] = useState(1);
  const [parent, setParent] = useState("");
  const [roles, setRoles] = useState(member?.roles ?? []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const catalog = useData<Page<RecordRow>>(query("roles", { [hotel ? "hotel" : "organization"]: profile.id, status: "active", page }));
  const parents = useData<Page<RecordRow>>(hotel && !member && profile.organization ? query(`organizations/${profile.organization}/members`, { status: "active", page: parentPage }) : null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (hotel && roles.length < 1) { setError("Choose at least one hotel role."); return; }
    const body: { roles: string[]; organization_member?: string; email?: string } = { roles };
    if (!member) {
      if (hotel) body.organization_member = parent;
      else body.email = String(new FormData(event.currentTarget).get("email"));
    }
    setBusy(true); setError("");
    try {
      await request(member ? `${path}/${member.id}` : path, member ? "PATCH" : "POST", body);
      saved(member ? "Membership roles updated." : "Member enrolled.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save membership."); }
    finally { setBusy(false); }
  }

  return <form method="post" onSubmit={submit} className="my-4 rounded-lg border border-slate-200 p-4">
    <h3 className="font-medium">{member ? `Roles for ${member.name}` : "Enroll an existing account"}</h3>
    <Feedback error={error || parents.error || catalog.error} />
    <fieldset disabled={busy} className="mt-3 grid gap-3">
      {!member && (hotel ? <div>
        <label className="grid gap-1 text-sm">Parent organization member
          <select className={input} required value={parent} onChange={(event) => setParent(event.target.value)}>
            <option value="">Select a member</option>
            {parent && !parents.data?.data.some(({ id }) => id === parent) && <option value={parent}>Selected member ({parent})</option>}
            {parents.data?.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {parents.data && parents.data.meta.last_page > 1 && <Pagination meta={parents.data.meta} change={setParentPage} />}
      </div> : <label className="grid gap-1 text-sm">Account email<input name="email" type="email" required maxLength={255} className={input} /></label>)}
      <div className="grid gap-2 text-sm">
        <p>Role selection · {roles.length} selected</p>
        {catalog.data?.data.map(({ id, name }) => <label key={id} className="flex gap-2"><input type="checkbox" checked={roles.includes(id)}
          disabled={roles.length >= 20 && !roles.includes(id)}
          onChange={(event) => setRoles(event.target.checked ? [...roles, id] : roles.filter((role) => role !== id))} />{name}</label>)}
        {roles.filter((id) => !catalog.data?.data.some((role) => role.id === id)).map((id) =>
          <button key={id} type="button" className={`${button} justify-self-start`} onClick={() => setRoles(roles.filter((role) => role !== id))}>Remove selected role {id}</button>)}
        {catalog.data && catalog.data.meta.last_page > 1 && <Pagination meta={catalog.data.meta} change={setPage} />}
      </div>
      <div className="flex gap-2"><button type="submit" className={primary}>{busy ? "Saving…" : "Save membership"}</button><button type="button" className={button} onClick={cancel}>Cancel</button></div>
    </fieldset>
  </form>;
}
