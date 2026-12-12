"use client";
import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { contextChanged, query, request, useData, type Page, type RecordRow } from "./client";
import { Feedback, Pagination, Skeleton, button, card } from "./ui";

export default function HotelSelector() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const available = useData<Page<RecordRow>>(query("auth/hotels", { page }), revision);
  const selected = available.data?.selected_hotel;
  const listed = available.data?.data.find((hotel) => hotel.id === selected);
  const detail = useData<{ data: RecordRow }>(selected && !listed ? `hotels/${selected}` : null, revision);

  useEffect(() => {
    function refresh() { setRevision((value) => value + 1); }
    window.addEventListener(contextChanged, refresh);
    return () => window.removeEventListener(contextChanged, refresh);
  }, []);

  async function select(id: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await request(`auth/hotels/${id}/select`, "POST");
      window.location.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not select property.");
      setBusy(false);
    }
  }

  return <div className="relative">
    <button className={button} type="button" aria-label="Select hotel" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Building2 size={17} className="text-[#575bd5]" />
      <span className="hidden max-w-36 truncate sm:inline">{listed?.name ?? detail.data?.data.name ?? "Select hotel"}</span>
    </button>
    {open && <div className={`${card} fixed inset-x-3 top-16 z-40 max-h-[75vh] overflow-auto shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80`}>
      <h2 className="text-sm font-semibold">Hotel workspace</h2>
      <Feedback error={error || available.error} />
      {!available.data && !available.error && <Skeleton />}
      {available.data?.meta.total === 0 && <p className="mt-3 text-sm text-slate-600">No active hotels available.</p>}
      <ul className="my-2 grid gap-1">{available.data?.data.map((hotel) => <li key={hotel.id}>
        <button className={`${button} w-full justify-start`} type="button" disabled={busy || selected === hotel.id} onClick={() => select(hotel.id)}>{hotel.name}{selected === hotel.id && " · selected"}</button>
      </li>)}</ul>
      {available.data && available.data.meta.last_page > 1 && <Pagination meta={available.data.meta} change={setPage} />}
    </div>}
  </div>;
}
