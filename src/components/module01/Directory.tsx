"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import type { Module01Capabilities } from "@/types/auth";
import { query, useData, type Page, type RecordRow, type Kind } from "./client";
import ProfileForm, { businessTypes, organizationTypes } from "./ProfileForm";
import { Feedback, Options, Pagination, Skeleton, Table, button, card, input, primary } from "./ui";

function HotelCount({ status, revision }: { status: "active" | "suspended"; revision: number }) {
  const result = useData<Page<RecordRow>>(query("hotels", { status, per_page: 1 }), revision);
  return <div className={card}><p className="text-sm capitalize text-slate-600">{status} hotels</p>
    <p className="text-2xl font-semibold">{result.data?.meta.total ?? "—"}</p></div>;
}

export default function Directory({ kind, capabilities, register }: { kind: Kind; capabilities: Module01Capabilities; register: boolean }) {
  const router = useRouter();
  const hotel = kind === "hotels";
  const canCreate = hotel ? capabilities.create_hotels : capabilities.create_organizations;
  const canView = hotel ? capabilities.view_hotels : capabilities.view_organizations;
  const [adding, setAdding] = useState(register && canCreate);
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [filters, setFilters] = useState({ search: "", status: "", organization: "", type: "", page: 1 });
  const list = useData<Page<RecordRow>>(canView ? query(kind, {
    search: filters.search, status: filters.status, page: filters.page,
    ...(hotel ? { organization: filters.organization, business_type: filters.type } : { type: filters.type }),
  }) : null, revision);
  const [organizationPage, setOrganizationPage] = useState(1);
  const organizations = useData<Page<RecordRow>>(hotel && canView && capabilities.view_organizations ? query("organizations", { page: organizationPage }) : null);

  function filter(name: string, value: string) {
    setFilters((previous) => ({ ...previous, [name]: value, page: 1 }));
  }
  const label = hotel ? "hotel" : "organization";

  return <div className="mx-auto max-w-7xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold capitalize">{kind}</h1>
      {canCreate && !adding && <button className={primary} onClick={() => setAdding(true)}><Plus size={17} /> Register {label}</button>}
    </div>
    <Feedback notice={notice} />
    {adding && <ProfileForm kind={kind} allowOrganizationCreate={capabilities.create_organizations} cancel={() => setAdding(false)} saved={(record) => {
      setAdding(false); setRevision((value) => value + 1); setNotice(`${record.name} was registered.`);
    }} />}
    {hotel && canView && <div className="grid gap-3 sm:grid-cols-2"><HotelCount status="active" revision={revision} /><HotelCount status="suspended" revision={revision} /></div>}
    {canView && <section className={card}>
      <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        filter("search", String(new FormData(event.currentTarget).get("search") ?? "").trim());
      }}>
        <label className="grid gap-1 text-sm">Search<input name="search" maxLength={100} className={input} placeholder="Search by name" /></label>
        <button className={button} type="submit"><Search size={16} /> Search</button>
        <label className="grid gap-1 text-sm">Status<select className={input} value={filters.status} onChange={(event) => filter("status", event.target.value)}><option value="">All statuses</option><Options values={["active", "suspended"]} /></select></label>
        <label className="grid gap-1 text-sm">Type<select className={input} value={filters.type} onChange={(event) => filter("type", event.target.value)}><option value="">All types</option><Options values={hotel ? businessTypes : organizationTypes} /></select></label>
        {hotel && capabilities.view_organizations && <label className="grid gap-1 text-sm">Organization<select className={input} value={filters.organization} onChange={(event) => filter("organization", event.target.value)}><option value="">All organizations</option>{organizations.data?.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>}
      </form>
      {organizations.data && organizations.data.meta.last_page > 1 && <Pagination meta={organizations.data.meta} change={(page) => { filter("organization", ""); setOrganizationPage(page); }} />}
      <Feedback error={list.error} />
      {!list.data && !list.error && <Skeleton />}
      {list.data && <>
        {list.data.data.length > 0 ? <Table columns={["Name", "Type", "Status", hotel ? "Code" : "Country"]}>
          {list.data.data.map((record) => <tr key={record.id}>
            <td><Link className="font-medium text-[#575bd5] hover:underline" href={`/${kind}/${record.id}`}>{record.name}</Link></td>
            <td className="capitalize">{String(record[hotel ? "business_type" : "type"])}</td>
            <td className="capitalize">{record.status}</td>
            <td>{String(record[hotel ? "code" : "country"] ?? "—")}</td>
          </tr>)}
        </Table> : <div className="rounded-lg bg-slate-50 px-4 py-10 text-center">
          <p className="mb-3 text-sm text-slate-600">No {kind} match these filters.</p>
          {canCreate && !adding && <button className={primary} onClick={() => setAdding(true)}>Register {label}</button>}
        </div>}
        <Pagination meta={list.data.meta} change={(page) => setFilters((previous) => ({ ...previous, page }))} />
      </>}
    </section>}
    {hotel && canView && <form className={`${card} flex flex-wrap items-end gap-2`} onSubmit={(event) => {
      event.preventDefault();
      const id = new FormData(event.currentTarget).get("archived");
      if (typeof id === "string" && /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(id)) router.push(`/hotels/${id}?restore=1`);
    }}>
      <label className="grid gap-1 text-sm">Archived hotel ID<input name="archived" className={input} required pattern="[0-7][0-9A-HJKMNP-TV-Z]{25}" /></label>
      <button type="submit" className={button}>Open recovery</button>
    </form>}
  </div>;
}
