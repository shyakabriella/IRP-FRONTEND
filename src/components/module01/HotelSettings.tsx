"use client";
import { useState, type FormEvent } from "react";
import { ModuleError, request, useData } from "./client";
import { Feedback, Skeleton, card, input, primary } from "./ui";

type Settings = {
  currency: string; timezone: string; language: string; tax_rate: string; service_charge_rate: string;
  operations: Record<string, string | boolean>;
};

const general = [
  { name: "currency", label: "Currency", pattern: "[A-Z]{3}" },
  { name: "timezone", label: "IANA time zone" },
  { name: "language", label: "Language", pattern: "[a-z]{2,3}(-[A-Z]{2})?" },
  { name: "tax_rate", label: "Tax rate (%)", type: "number" },
  { name: "service_charge_rate", label: "Service charge (%)", type: "number" },
] as const;

export default function HotelSettings({ id, editable }: { id: string; editable: boolean }) {
  const path = `hotels/${id}/settings`;
  const [revision, setRevision] = useState(0);
  const [saved, setSaved] = useState(false);
  const read = useData<{ data: Settings }>(path, revision);
  return <section className={card}>
    <h2 className="text-lg font-semibold">Hotel settings</h2>
    <Feedback error={read.error} notice={saved ? "Settings saved." : undefined} />
    {!read.data && !read.error && <Skeleton />}
    {read.data && <SettingsForm key={revision} path={path} settings={read.data.data} editable={editable} saved={() => { setSaved(true); setRevision((value) => value + 1); }} />}
  </section>;
}

function SettingsForm({ path, settings, editable, saved }: { path: string; settings: Settings; editable: boolean; saved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const patch: Record<string, unknown> = {};
    for (const { name } of general) {
      const field = data.get(name);
      if (field !== settings[name]) patch[name] = field;
    }
    const operations: Record<string, string | boolean> = {};
    for (const key of ["accepts_orders", "prices_include_tax", "check_in_time", "check_out_time"]) {
      const value = data.get(key);
      if (value === null || value === "") continue;
      const next = key.endsWith("_time") ? String(value) : value === "1";
      if (next !== settings.operations?.[key]) operations[key] = next;
    }
    if (Object.keys(operations).length) patch.operations = operations;
    if (!Object.keys(patch).length) return;
    setBusy(true); setError(""); setFields({});
    try { await request(path, "PATCH", patch); saved(); }
    catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save settings.");
      if (cause instanceof ModuleError) setFields(cause.fields);
    } finally { setBusy(false); }
  }

  return <form method="post" onSubmit={submit} className="mt-3">
    <Feedback error={error} />
    <fieldset disabled={!editable || busy} className="grid gap-3 sm:grid-cols-2">
      {general.map((field) => <label key={field.name} className="grid gap-1 text-sm">{field.label}
        <input className={input} name={field.name} required type={"type" in field ? field.type : "text"}
          pattern={"pattern" in field ? field.pattern : undefined} min={0} max={100} step=".01" defaultValue={settings[field.name]} />
        {fields[field.name] && <span className="text-red-700">{fields[field.name][0]}</span>}
      </label>)}
      {[["accepts_orders", "Accepts orders"], ["prices_include_tax", "Prices include tax"]].map(([key, label]) => <label className="grid gap-1 text-sm" key={key}>{label}
        <select name={key} className={input} defaultValue={settings.operations?.[key] === undefined ? "" : settings.operations[key] ? "1" : "0"}>
          <option value="" disabled>Unconfigured</option><option value="1">Yes</option><option value="0">No</option>
        </select>
        {fields[`operations.${key}`] && <span className="text-red-700">{fields[`operations.${key}`][0]}</span>}
      </label>)}
      {[["check_in_time", "Check-in time"], ["check_out_time", "Check-out time"]].map(([key, label]) => <label className="grid gap-1 text-sm" key={key}>{label}
        <input type="time" name={key} className={input} defaultValue={String(settings.operations?.[key] ?? "")} />
        {fields[`operations.${key}`] && <span className="text-red-700">{fields[`operations.${key}`][0]}</span>}
      </label>)}
      {editable && <button className={`${primary} justify-self-start`}>{busy ? "Saving…" : "Save settings"}</button>}
    </fieldset>
  </form>;
}
