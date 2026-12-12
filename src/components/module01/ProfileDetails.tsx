"use client";
import { useState } from "react";
import Link from "next/link";
import { contextChanged, request, useData, type Kind, type RecordRow } from "./client";
import ProfileForm, { profileFields } from "./ProfileForm";
import Members from "./Members";
import HotelSettings from "./HotelSettings";
import Catalog from "./Catalog";
import { Feedback, Skeleton, button, card } from "./ui";

type Action = "activate" | "suspend" | "archive" | "restore";
const confirmations: Record<Action, string> = {
  activate: "Activate this profile?",
  suspend: "Suspend this profile and restrict its operations?",
  archive: "Archive this hotel? Its memberships and settings will be retained.",
  restore: "Restore this hotel with its previous lifecycle status?",
};

export default function ProfileDetails({ kind, id, restore, viewParent }: { kind: Kind; id: string; restore: boolean; viewParent: boolean }) {
  const [revision, setRevision] = useState(0);
  const [archived, setArchived] = useState(false);
  const [recoveryRequested, setRecoveryRequested] = useState(restore);
  const [editing, setEditing] = useState(false);
  const [panel, setPanel] = useState<"members" | "settings" | "roles" | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error?: string; notice?: string }>({});
  const hotel = kind === "hotels";
  const path = `${kind}/${id}`;
  const record = useData<{ data: RecordRow }>(archived ? null : path, revision);
  const profile = record.data?.data;

  async function lifecycle(action: Action) {
    if (busy || !window.confirm(confirmations[action])) return;
    setBusy(true); setFeedback({});
    try {
      if (action === "archive") {
        await request(path, "DELETE");
        setArchived(true);
        setFeedback({ notice: "Hotel archived. Keep this public ID to restore it later." });
      } else {
        const { data } = await request<{ data: RecordRow }>(`${path}/${action}`, "PATCH");
        setArchived(false); setRecoveryRequested(false);
        setFeedback({ notice: `${data.name} is ${data.status}.` });
      }
      setPanel(null); setEditing(false); setRevision((value) => value + 1);
      window.dispatchEvent(new Event(contextChanged));
    } catch (cause) { setFeedback({ error: cause instanceof Error ? cause.message : "Lifecycle action failed." }); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-7xl space-y-4">
    <Link href={`/${kind}`} className="text-sm text-[#575bd5]">Back to {kind}</Link>
    <Feedback error={feedback.error ?? record.error} notice={feedback.notice} />
    {!profile && !record.error && !archived && <Skeleton />}
    {hotel && (archived || (recoveryRequested && record.error)) && <section className={card}>
      <h1 className="text-lg font-semibold">Restore archived hotel</h1><p className="my-2 break-all text-sm">{id}</p>
      <button disabled={busy} className={button} onClick={() => lifecycle("restore")}>Restore hotel</button>
    </section>}
    {profile && <>
      <section className={card}>
        <h1 className="text-2xl font-semibold">{profile.name}</h1>
        <p className="mt-1 text-sm capitalize text-slate-600">{profile.status}</p>
        <dl className="my-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          {profileFields(kind).map(({ key, label }) => <div className="min-w-0 break-words" key={key}>
            <dt className="font-medium">{label}</dt><dd>{String(profile[key] ?? "—")}</dd>
          </div>)}
          <div><dt className="font-medium">Public ID</dt><dd className="break-all">{id}</dd></div>
          {hotel && profile.organization && <div><dt className="font-medium">Organization</dt><dd className="break-all">{viewParent ? <Link className="text-[#575bd5]" href={`/organizations/${profile.organization}`}>{profile.organization}</Link> : profile.organization}</dd></div>}
        </dl>
        <div className="flex flex-wrap gap-2">
          {(!hotel || profile.status === "active") && <button className={button} disabled={busy} onClick={() => setEditing(!editing)}>Edit profile</button>}
          {profile.status === "active" ? <button className={button} disabled={busy} onClick={() => lifecycle("suspend")}>Suspend</button>
            : <button className={button} disabled={busy} onClick={() => lifecycle("activate")}>Activate</button>}
          {hotel && <button className={`${button} text-red-700`} disabled={busy} onClick={() => lifecycle("archive")}>Archive hotel</button>}
        </div>
      </section>
      {editing && <ProfileForm kind={kind} profile={profile} cancel={() => setEditing(false)} saved={(saved) => {
        setFeedback({ notice: `${saved.name} was updated.` }); setEditing(false); setRevision((value) => value + 1);
        if (hotel) window.dispatchEvent(new Event(contextChanged));
      }} />}
      <div className="flex flex-wrap gap-2">
        <button className={button} aria-pressed={panel === "members"} onClick={() => setPanel(panel === "members" ? null : "members")}>Membership</button>
        {hotel && <button className={button} aria-pressed={panel === "settings"} onClick={() => setPanel(panel === "settings" ? null : "settings")}>Settings</button>}
        {hotel && profile.status === "active" && <button className={button} aria-pressed={panel === "roles"} onClick={() => setPanel(panel === "roles" ? null : "roles")}>Hotel roles</button>}
      </div>
      {panel === "members" && <Members kind={kind} profile={profile} />}
      {panel === "settings" && <HotelSettings id={id} editable={profile.status === "active"} />}
      {panel === "roles" && <Catalog kind="roles" hotel={id} />}
    </>}
  </div>;
}
